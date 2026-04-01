import { TestBed } from '@angular/core/testing';
import { PaymentApiService } from './payment.service';

describe('PaymentService', () => {
  let service: PaymentApiService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(PaymentApiService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
