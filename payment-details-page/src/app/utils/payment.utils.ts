export function createNewPaymentPayload
    (
        paymentData: any,
        customerData: any,
        incrementOrderId: (value: any) => string,
        invLineAmount: number,
        invTaxAmount: number,
        payableLineAmount: number,
        payableTaxAmount: number,
        totalPayable: number
    ) {
     // Calculate manually
     let calculatedTaxPayable = totalPayable - payableLineAmount;
     let calculatedLinePayable = totalPayable - calculatedTaxPayable;
 
     // Ensure values are not negative
     let finalTaxPayable = Math.max(calculatedTaxPayable, 0);
     let finalLinePayable = Math.max(calculatedLinePayable, 0);
    
     console.log('finalTaxPayable', finalTaxPayable);
      console.log('finalLinePayable', finalLinePayable);

    return {
        "customerId": customerData?.id || "",
        "customerPhone": customerData?.phone || "",
        "customeremail": customerData?.email || "",
        "customerName": customerData?.fullName || "",
        "customerBankAccountNumber": customerData?.bankAccountNumber || "",
        "customerBankIfsc": customerData?.bankIfsc || "",
        "customerBankCode": customerData?.bankCode || "",
        "customerUid": customerData?.uid || "",
        "orderId": incrementOrderId(customerData?.orderId) || "",
        "orderAmount": totalPayable || "",
        "orderCurrency": customerData?.orderCurrency || "",
        "paymentstatus": customerData?.paymentStatus || "",
        "merchant_ID": paymentData?.merchant_id || "",
        "VendorSplit": [
            {
                "vendor_id": "test03",
                "percentage": 50,
                "tags": {
                    "product": "Dri-Fit trouser111111",
                    "AWB": "NIKE12334"
                }
            },
            {
                "vendor_id": "test04",
                "percentage": 40,
                "tags": {
                    "product": "Gym T-shirt22222",
                    "AWB": "NIKE45673"
                }
            }
        ],
        "nS_CustomerDetails": {
            "ns_Line_Amt": invLineAmount?.toLocaleString() || "",
            "ns_Tax_Amt": invTaxAmount?.toLocaleString() || "",
            "nS_Line_Balance": finalLinePayable?.toLocaleString() || "", //cannot be empty
            "nS_Tax_Balance": finalTaxPayable?.toLocaleString() || "", //cannot be empty
            "ns_Total_Payable": totalPayable?.toLocaleString() || "",
            "nS_UserId": customerData?.userId || "", //required
            "nS_Internal_ID": paymentData?.internalId || "",
            "nS_UserName": customerData?.userName || "",
            "nS_Min_Due_Amt": paymentData?.dueAmount || "",
            "ns_Paid_line_Amt": paymentData?.paidLineAmount?.toLocaleString() || "",
            "ns_paid_Tax_Amt": paymentData?.paidTaxAmount?.toLocaleString() || "",
            "nS_Line_Acc_Number": paymentData?.lineAccountNumber || "",
            "nS_Tax_Acc_Number": paymentData?.taxAccountNumber?.toLocaleString() || "", //required
            "nS_Line_Acc": paymentData?.lineAccount || "",
            "nS_Tax_Acc": paymentData?.taxAccount || "",
            "nS_Line_Percentage": paymentData?.linePercentage?.toLocaleString() || "", //required
            "nS_Tax_Percentage": paymentData?.taxPercentage?.toLocaleString() || "",  //required
            "nS_Cust_Id": customerData?.customerId?.toLocaleString() || "", //required
            "nS_Invice_Id": paymentData?.invoiceId || "",
            "nS_Exp_Day": 2, //in days from backend  
            "nS_Total_OutStanding_Perc": paymentData?.minPayableInPercent || "",
            "attribute1": customerData?.project || "",
            "attribute2": customerData?.unit || "",
            "attribute3": paymentData?.date || "",
            "attribute4": paymentData?.demandLetterNo || "",
            "attribute5": paymentData?.attribute5?.toLocaleString() || "", //required
            "nS_Process_Flag": paymentData?.processFlag || "",
            "vendor_id":paymentData?.lineAccountNumber|| ""
        }
    };
}