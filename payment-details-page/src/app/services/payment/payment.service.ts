import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment.prod';
import { SecureStorageService } from '../secure/secure-storage.service';

@Injectable({
  providedIn: 'root'
})
export class PaymentApiService {
  constructor(private http: HttpClient, private secureStorage: SecureStorageService,
  ) { }

  // Fetch Payment Details with Bearer Token
  getPaymentDetails(payload: any): Observable<any> {
    return this.http.post<any>(
      `${environment.apiUrl}/api/IntegrationPayment/GetDetailsByNs_Internal_ID`,
      payload,
    );
  }

  // Update Session ID
  updateSessionId(payload: any): Observable<any> {
    return this.http.post<any>(
      `${environment.apiUrl}/api/IntegrationPayment/CreateCashFreePaymentSessionIdOrder/SplitVendor`,
      payload,
    );
  }

}
