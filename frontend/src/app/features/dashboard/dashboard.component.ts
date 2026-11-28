import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from '../../shared/components/sidebar/sidebar.component';
import { HeaderComponent } from '../../shared/components/header/header.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, HeaderComponent],
  template: `
    <div class="flex h-screen overflow-hidden bg-bg">
      <app-sidebar [open]="menuOpen()" (close)="menuOpen.set(false)"></app-sidebar>

      <div class="flex flex-1 flex-col overflow-hidden">
        <app-header (menu)="menuOpen.set(true)"></app-header>
        <main class="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">
          <div class="mx-auto max-w-7xl">
            <router-outlet></router-outlet>
          </div>
        </main>
      </div>
    </div>
  `,
})
export class DashboardComponent {
  /** Mobile sidebar drawer state. */
  readonly menuOpen = signal(false);
}
