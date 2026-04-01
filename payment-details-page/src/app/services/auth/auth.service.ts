import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from 'src/environments/environment.prod';
import { SecureStorageService } from '../secure/secure-storage.service';

@Injectable({
  providedIn: 'root'
})
export class LoginApiService {
  constructor(private http: HttpClient, private secureStorage: SecureStorageService,
  ) { }

  // User Login
  userLogin(payload: any): Observable<any> {
    return this.http.post<any>(
      `${environment.apiUrl}/api/Auth/login`,
      payload
    ).pipe(tap(res => {
      this.secureStorage.setItem('authToken', res?.data?.token);
    }));
  }
}
