import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { appRoutes } from './app.routes';
import { CUSTOMER_GATEWAY_PORT } from './customer/application/ports/customer.gateway.port';
import { HttpCustomerAdapter } from './customer/infrastructure/http-customer.adapter';
import { LEARNING_GATEWAY_PORT } from './learning/application/ports/learning.gateway.port';
import { HttpLearningAdapter } from './learning/infrastructure/http-learning.adapter';
import { ORDER_GATEWAY_PORT } from './order/application/ports/order.gateway.port';
import { HttpOrderAdapter } from './order/infrastructure/http-order.adapter';
import { PAYMENT_GATEWAY_PORT } from './payment/application/ports/payment.gateway.port';
import { HttpPaymentAdapter } from './payment/infrastructure/http-payment.adapter';
import { PRODUCT_GATEWAY_PORT } from './product/application/ports/product.gateway.port';
import { HttpProductAdapter } from './product/infrastructure/http-product.adapter';
import { httpTraceInterceptor } from './shared/infrastructure/http-trace.interceptor';

/**
 * Composition Root (Clean Architecture Dependency Inversion):
 * Binds abstract Application Ports (InjectionToken) to concrete HTTP Infrastructure Adapters.
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(appRoutes),
    provideHttpClient(withInterceptors([httpTraceInterceptor])),
    { provide: PRODUCT_GATEWAY_PORT, useExisting: HttpProductAdapter },
    { provide: CUSTOMER_GATEWAY_PORT, useExisting: HttpCustomerAdapter },
    { provide: ORDER_GATEWAY_PORT, useExisting: HttpOrderAdapter },
    { provide: PAYMENT_GATEWAY_PORT, useExisting: HttpPaymentAdapter },
    { provide: LEARNING_GATEWAY_PORT, useExisting: HttpLearningAdapter },
  ],
};
