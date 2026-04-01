import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DatePipe } from '@angular/common';
import { environment } from 'src/environments/environment.prod';
import { createNewPaymentPayload } from '../utils/payment.utils';
import { PaymentApiService } from '../services/payment/payment.service';
import { SecureStorageService } from '../services/secure/secure-storage.service';
import { LoginApiService } from '../services/auth/auth.service';

@Component({
  selector: 'app-payment-details',
  templateUrl: './payment-details.component.html',
  styleUrls: ['./payment-details.component.css']
})

export class PaymentDetailsComponent implements OnInit {
  // IDs from query params
  internalId!: any;
  paymentSessionId!: any;

  // Form group for payment form
  paymentForm!: FormGroup;

  // State variables 
  validationMessage: string = '';
  helperText: string = '';
  apiFailed: boolean = false;
  showTooltip: boolean = false;
  isTotalPayableZero: boolean = false;
  loading: boolean = false;
  isModalOpen: boolean = false;
  userProceeded: boolean = false;

  // Data holders
  customerData: any = {};
  paymentData: any = {};
  maxTotalPayable: number = 0;

  constructor(
    private fb: FormBuilder,
    private datePipe: DatePipe,
    private route: ActivatedRoute,
    private authService: LoginApiService,
    private paymentService: PaymentApiService,
    private secureStorage: SecureStorageService,
  ) { }

  ngOnInit(): void {
    // Fetch query params and remove them from URL 
    this.route.queryParams.subscribe(params => {
      this.internalId = params['NS_Internal_ID'];
      this.paymentSessionId = params['PaymentSessionId'];
      if (this.internalId && this.paymentSessionId) {
        this.secureStorage.setItem('internalId', this.internalId);
        this.secureStorage.setItem('paymentSessionId', this.paymentSessionId);
      }
      // Remove query params from the URL
      const cleanUrl = window.location.origin + window.location.pathname + 'payment-details';
      window.history.replaceState({}, '', cleanUrl);
      this.userAuthentication();
    });

    // Load stored values
    const internalId = this.secureStorage.getItem('internalId');
    const paymentSessionId = this.secureStorage.getItem('paymentSessionId');
    this.internalId = internalId;
    this.paymentSessionId = paymentSessionId;
  }

  // Step 1: Authenticate user before proceeding
  userAuthentication() {
    this.loading = true; // Start loader
    this.helperText = "Authenticating user, please wait a moment...";
    const payload = this.secureStorage?.getUser();
    this.authService?.userLogin(payload).subscribe(
      response => {
        if (response?.status === 'Ok') {
          this.fetchPaymentDetails();
          this.loading = false;
          this.helperText = "";
        }
      },
      error => {
        console.error("API Error:", error);
        this.loading = false; // Stop loader on network/API failure
        this.apiFailed = true;
        this.helperText = "Authentication failed, please try again later.";
        return;
      }
    );
  }

  // Step 2: Fetch payment-related details
  fetchPaymentDetails() {
    this.loading = true; // Start loader
    this.helperText = "Fetching payment details...";
    const payload = {
      ns_Internal_ID: this.internalId || null,
      paymentSession_ID: this.paymentSessionId || null,
    };
    this.paymentService.getPaymentDetails(payload).subscribe(
      response => {
        if (response?.status === 'Ok') {
          this.populateCustomerAndPaymentData(response);
          if (payload.paymentSession_ID) {
            this.initializePaymentForm();
          }
          this.loading = false;
          this.helperText = "";
        } else {
          alert(response?.message || 'Some error occured, please try again later');
        }
      },
      error => {
        console.error("API Error:", error);
        this.loading = false; // Stop loader on network/API failure
        this.apiFailed = true;
        this.helperText = "Session expired, please try again later.";
      }
    );
  }

  // Step 3: Initialize the payment form with values
  private initializePaymentForm() {
    const minPayablePercent = Number(this.paymentData.minPayableInPercent) || 0;
    const totalPayable = this.parseAmount(this.paymentData.totalPayable);
    // min. payable calculation here
    let minPayable;
     minPayable =this.parseAmount((minPayablePercent / 100) * totalPayable);
     //minPayable=minPayable.toFixed(2);
    if( minPayable < this.paymentData.taxAmount)
    {
      minPayable=this.paymentData.taxAmount;
    }

    const check = this.formatAmount(minPayable);
    //console.log('check: ', check);
    const invoiceAmount = this.paymentData.lineAmount + this.paymentData.taxAmount;
    const totalPaidAmount = this.paymentData.paidLineAmount + this.paymentData.paidTaxAmount;
    // Data prefilling at the first place i.e payment form with values
    this.paymentForm = this.fb.group({
      totalPayable: [
        this.formatToINR(this.paymentData.totalPayable),
        [Validators.required, Validators.pattern(/^[0-9]+(\.[0-9]{1,2})?$/)]
      ],
      totalPayableLineAmount: [this.paymentData?.payableLineAmount || '0.00'],
      totalPayableTaxAmount: [this.paymentData?.payableTaxAmount || '0.00'],
      invoiceAmount: [this.formatAmount(invoiceAmount)],
      totalPaidAmount: [this.formatAmount(totalPaidAmount)],
      minPayable: [this.formatAmount(minPayable)]
    });
    // Subscribe to totalPayable changes
    this.paymentForm.get('totalPayable')?.valueChanges.subscribe((value) => {
      this.isTotalPayableZero = this.parseAmount(value) === 0; // Disable if 0
      this.validateAndDistribute();
    });

    // console.log('Check this.formatToINR(this.paymentData.totalPayable)', this.formatToINR(this.paymentData.totalPayable));
  }

formatToINR(value: number | string | Number): string {
  const num = typeof value === 'number' ? value : Number(value);

  if (isNaN(num)) {
    return 'Invalid number';
  }

  return num.toLocaleString('en-IN');
}


  // Step 4: Populate customer and payment data from API response
  private populateCustomerAndPaymentData(response: any) {
    this.customerData = {
      project: response?.attributE1,
      unit: response?.attributE2,
      fullName: response?.customer_Name,
      email: response?.customer_Email,
      id: response?.customer_Id,
      phone: response?.customer_Phone,
      bankAccountNumber: response?.customer_Bank_Account_Number,
      bankIfsc: response?.customer_Bank_Ifsc,
      bankCode: response?.customer_Bank_Code,
      uid: response?.customer_Uid,
      orderId: response?.order_Id,
      orderAmount: response?.order_Amount,
      orderCurrency: response?.order_Currency,
      paymentStatus: response?.payment_Status,
      userId: response?.nS_User_ID,
      userName: response?.nS_User_Name,
      customerId: response?.nS_Cust_ID,
    };
    this.paymentData = {
      date: response?.attributE3,
      demandLetterNo: response?.attributE4,
      attribute5: response?.attribuT5,
      paidLineAmount: this.parseAmount(response?.nS_Paid_Line_Amt),
      paidTaxAmount: this.parseAmount(response?.nS_Paid_Tax_Amt),
      lineAmount: this.parseAmount(response?.nS_Line_Amt),
      taxAmount: this.parseAmount(response?.nS_Tax_Amt),
      minPayableInPercent: response?.nS_Total_OutStanding_Perc,
      internalId: response?.nS_Internal_ID,
      currentPaySessionId: response?.payment_session_id,
      payableLineAmount: this.parseAmount(response?.nS_Line_Balance),
      payableTaxAmount: this.parseAmount(response?.nS_Tax_Balance),
      totalPayable: response?.nS_Total_Payable,
      dueAmount: response?.nS_Min_Due_Amt,
      lineAccountNumber: response?.nS_Line_Acc_Number,
      taxAccountNumber: response?.nS_Tax_Acc_Number,
      lineAccount: response?.nS_Line_Acc,
      taxAccount: response?.nS_Tax_Acc,
      linePercentage: response?.nS_Line_Perc,
      taxPercentage: response?.nS_Tax_Perc,
      invoiceId: response?.nS_Inv_ID,
      expDays: response?.nS_Exp_Days,
      processFlag: response?.nS_Process_Flag,
      merchant_id: response?.merchant_id,
      vendor_id: response?.nS_Line_Acc_Number //response?.vendor_id
    };
    
    this.maxTotalPayable = this.parseAmount(response?.nS_Total_Payable);
  }

  // Step 5: Validate and distribute line vs tax amount
  validateAndDistribute(): void {
    let totalPayable = this.parseAmount(this.paymentForm.get('totalPayable')?.value);
    const minPayable = this.parseAmount(this.paymentForm.get('minPayable')?.value);
    const maxLimit = this.maxTotalPayable || 0;

    // Ensure totalPayable doesn't exceed total amount
    if (totalPayable > maxLimit) {
      this.paymentForm.patchValue(
        { totalPayable: this.parseAmount(maxLimit) },
        { emitEvent: false }
      );
    }

    //Validation if user enters lesser amount
    this.validationMessage = totalPayable < minPayable && totalPayable !== 0
      ? `Total Payable must be at least ₹${this.formatAmount(minPayable)}`
      : '';

    // Priority: tax first, then line item
    let totalPayableTaxAmount = 0;
    let totalPayableLineAmount = 0;
    if (totalPayable > 0) {
      if (totalPayable >= this.paymentData.payableTaxAmount) {
        totalPayableTaxAmount = this.paymentData.payableTaxAmount;
        totalPayableLineAmount = totalPayable - this.paymentData.payableTaxAmount;
      } else {
        totalPayableTaxAmount = totalPayable;
      }
    }

    this.paymentForm.patchValue({
      totalPayableLineAmount: this.formatAmount(totalPayableLineAmount),
      totalPayableTaxAmount: this.formatAmount(totalPayableTaxAmount),
    }, { emitEvent: false });
  }

  // Handle keyboard input to allow only valid currency format
  // onlyAllowNumbers(event: KeyboardEvent) {
  //   const inputElement = event.target as HTMLInputElement;
  //   const inputValue = inputElement.value;
  //   const charCode = event.which ? event.which : event.keyCode;
  //   if (inputValue) {
  //     this.userProceeded = false;
  //   }
  //   // Allow numbers (0-9) and a single decimal point (.)
  //   if (
  //     charCode !== 46 && // Allow decimal point
  //     charCode > 31 &&
  //     (charCode < 48 || charCode > 57)
  //   ) {
  //     event.preventDefault();
  //     return;
  //   }

  //   // Prevent multiple decimal points
  //   if (charCode === 46 ) {
  //     event.preventDefault();
  //     return;
  //   }

  //   // Restrict to 2 decimal places
  //   const parts = inputValue;
  //   //.split('.');
  //   if (parts.length === 2 && parts[1].length >= 2) {
  //     event.preventDefault();
  //   }

  //   this.formatToINR(inputValue);
  // }

onlyAllowNumbers(event: KeyboardEvent) {
  const inputElement = event.target as HTMLInputElement;
  const char = event.key;

  // Allow navigation keys
  const navigationKeys = ['Backspace', 'Tab', 'ArrowLeft', 'ArrowRight', 'Delete'];
  if (navigationKeys.includes(char)) {
    return;
  }

  // Allow only numbers and one dot
  if (!/[0-9.]/.test(char)) {
    event.preventDefault();
    return;
  }

  const currentValue = inputElement.value;
  const cursorPos = inputElement.selectionStart ?? currentValue.length;

  // Predict the new value after key press
  const newValue = [
    currentValue.slice(0, cursorPos),
    char,
    currentValue.slice(cursorPos)
  ].join('');

  // Prevent more than one decimal point
  if ((newValue.match(/\./g) || []).length > 1) {
    event.preventDefault();
    return;
  }

  // Restrict to 2 decimal places
  const [_, decimal] = newValue.split('.');
  if (decimal?.length > 2) {
    event.preventDefault();
    return;
  }

  // Defer formatting to after keypress has updated DOM
  setTimeout(() => {
    const numericRawValue = inputElement.value.replace(/[^0-9.]/g, '');
    const formatted = this.formatToINR(numericRawValue);

    // Update the input field
    inputElement.value = formatted;

    // Update the form control without emitting to avoid loops
    this.paymentForm.get('totalPayable')?.setValue(formatted, { emitEvent: false });
  }, 0);
}


  // Converts string/number with commas into a clean number
  parseAmount(value: string | number): number {
    if (typeof value === 'string') {
      const cleaned = value.replace(/,/g, '');
      const num = parseFloat(cleaned);
      return isNaN(num) || num < 0 ? 0 : num;
    }
    return isNaN(value) || value < 0 ? 0 : value;
  }

  //Increment Order Id by 1 on every revised/new session
  incrementOrderId(value: string | number, increment: number = 2): string {
    // If it's a number, just add directly and return as string
    if (typeof value === 'number') {
      return (value + increment).toString();
    }

    // If it's a string, separate non-numeric and numeric parts
    if (typeof value === 'string') {
      const match = value.match(/(\D*)(\d+)/); // Match any leading non-digits and digits

      if (match) {
        const prefix = match[1]; // Non-numeric part
        const numPart = parseInt(match[2], 10); // Numeric part

        if (!isNaN(numPart)) {
          return prefix + (numPart + increment).toString(); // Add to the numeric part and return
        }
      }
    }

    // Fallback if no valid numeric part is found
    return increment.toString();
  }

  // Formats a number into Indian currency-style string with 2 decimal places
  formatAmount(value: number): string {
    return value.toLocaleString('en-IN');
  }

  formatDate(date: any) {
    return this.datePipe.transform(date, 'dd/MM/yyyy');
  }

  closeModal(): void {
    this.isModalOpen = false;
  }

  // Submit payment
  onSubmit(): void {
    let totalPayable = this.parseAmount(this.paymentForm.get('totalPayable')?.value);
    const minPayable = this.parseAmount(this.paymentForm.get('minPayable')?.value);
    console.log('this.paymentForm.valid', this.paymentForm.valid);
    console.log('this.validationMessage', !this.validationMessage);
    console.log('totalPayable', totalPayable);
    console.log('this.paymentForm', this.paymentForm.value)
    if ( !this.validationMessage && totalPayable !== 0) {
      let sessionId = this.paymentData.currentPaySessionId;
      const internalId = this.paymentData?.internalId;
      console.log('sessionId: ', sessionId, 'internalId: ', internalId);
      if (!sessionId || !internalId) {
        alert('Missing payment session details.');
        return;
      }
      console.log('this.maxTotalPayable', this.maxTotalPayable, 'totalPayable', totalPayable)
      // Show confirmation modal if the amount is changed
      if (this.maxTotalPayable !== totalPayable) {
        this.isModalOpen = true;
        return;
      }
      this.userProceeded = true;
      this.loading = true;
      this.helperText = "Payment initiated, you may leave this page now...";
      const paymentUrl = `${environment.paymentUrl}/PaymentCashFree.html?PaymentSessionId=${sessionId}&NS_Internal_ID=${internalId}`;
      window.open(paymentUrl, '_blank');
    } else {
      this.userProceeded = false;
      this.apiFailed = true;
      this.helperText = "Please enter a valid amount.";
      alert(this.validationMessage || `Total Payable must be at least ₹${this.formatAmount(minPayable)}`);
    }
  }

  // When user confirms different amount, create a new session
  newPaymentSession(): void {
    const lineAmount = this.parseAmount(this.paymentData?.lineAmount);
    const taxAmount = this.parseAmount(this.paymentData?.taxAmount);

    const payableLineAmount = this.parseAmount(this.paymentForm.get('totalPayableLineAmount')?.value);
    const payableTaxAmount = this.parseAmount(this.paymentForm.get('totalPayableTaxAmount')?.value);
    // const payableLineAmount = this.parseAmount(this.paymentData?.payableLineAmount);
    // const payableTaxAmount = this.parseAmount(this.paymentData?.payableTaxAmount);
    let totalPayable = this.parseAmount(this.paymentForm.get('totalPayable')?.value);
     console.log('totalPayable', totalPayable);
       console.log('payableLineAmount', payableLineAmount);
       console.log('payableTaxAmount', payableTaxAmount);
    const internalId = this.paymentData?.internalId;

    const payload = createNewPaymentPayload(this.paymentData, this.customerData, this.incrementOrderId, lineAmount, taxAmount, payableLineAmount, payableTaxAmount, totalPayable);

    console.log('payload newPaymentSession: ', payload);
    // Proceed to pay once new session id generated
    this.paymentService.updateSessionId(payload).subscribe(
      response => {
        if (response?.data?.payment_session_id) {
          const sessionId = response?.data?.payment_session_id;
          this.userProceeded = true;
          this.helperText = "Payment initiated you may leave this page now.";
          const paymentUrl = `${environment.paymentUrl}/PaymentCashFree.html?PaymentSessionId=${sessionId}&NS_Internal_ID=${internalId}`;
          window.open(paymentUrl, '_blank');
          this.closeModal();
        } else {
          this.userProceeded = false;
          this.apiFailed = true;
          this.helperText = "Failed to update payment session ID.";
          alert('Error updating payment session ID.');
        }
      },
      error => {
        alert(error?.title || 'One or more validation errors occurred');
        console.error("API Error:", error);
      }
    );
  }
}
