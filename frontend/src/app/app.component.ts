import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CustomerFacade } from './customer/application/facades/customer.facade';
import { OrderFacade } from './order/application/facades/order.facade';
import { CartDrawerComponent } from './order/presentation/cart-drawer.component';
import { PaymentEventsFacade } from './payment/application/facades/payment-events.facade';
import { ProductFacade } from './product/application/facades/product.facade';
import { HttpInspectorComponent } from './shared/presentation/http-inspector.component';
import { ToastContainerComponent } from './shared/presentation/toast-container.component';
import { TopBarComponent } from './shared/presentation/top-bar.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet,
    TopBarComponent,
    CartDrawerComponent,
    HttpInspectorComponent,
    ToastContainerComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen flex flex-col bg-[#f8fafc] text-slate-900">
      <app-top-bar />

      <main class="flex-1 pb-24">
        <router-outlet />
      </main>

      <app-cart-drawer />
      <app-http-inspector />
      <app-toast-container />
    </div>
  `,
})
export class AppComponent implements OnInit {
  private readonly productFacade = inject(ProductFacade);
  private readonly customerFacade = inject(CustomerFacade);
  private readonly orderFacade = inject(OrderFacade);
  private readonly paymentEventsFacade = inject(PaymentEventsFacade);

  ngOnInit(): void {
    void Promise.all([
      this.productFacade.load(),
      this.customerFacade.load(),
      this.orderFacade.load(),
      this.paymentEventsFacade.loadAll(),
    ]);
  }
}
