import { Injectable } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent } from '@angular/common/http';
import { Observable } from 'rxjs';
import { SecureStorageService } from '../services/secure/secure-storage.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(private secureStorage: SecureStorageService) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const token = this.secureStorage.getItem('authToken'); // Get token from secure storage

    if (token) {
      // Clone the request and set the Authorization header
      const clonedReq = req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`
        }
      });
      return next.handle(clonedReq);
    }

    return next.handle(req); // Proceed without modifying if token is not available
  }
}
