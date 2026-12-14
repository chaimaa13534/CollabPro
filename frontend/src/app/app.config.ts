import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, withComponentInputBinding, withViewTransitions } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideIcons } from '@ng-icons/core';
import {
    lucideActivity, lucideArrowRight, lucideArrowUpRight, lucideBell, lucideBoxes,
    lucideCalendar, lucideCalendarDays, lucideCheck, lucideChevronDown, lucideCircleAlert,
    lucideCircleCheck, lucideCircleX, lucideClock, lucideEye, lucideEyeOff, lucideHash,
    lucideInbox, lucideInfo, lucideKeyRound, lucideLayoutDashboard, lucideLock, lucideLockKeyhole,
    lucideLogOut, lucideMail, lucideMenu, lucideMonitor, lucideMoon, lucideRefreshCw, lucideSearch,
    lucideSearchX, lucideSettings, lucideShield, lucideShieldCheck, lucideSparkles, lucideSun,
    lucideUserCog, lucideUserRound, lucideUsers, lucideX, lucideZap,
    lucideArrowLeft, lucideFlag, lucideFolderKanban, lucideHistory, lucideListTodo,
    lucideMessageSquare, lucidePaperclip, lucidePlus, lucideSend, lucideTrash2, lucideUserPlus,
} from '@ng-icons/lucide';
import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';

export const appConfig: ApplicationConfig = {
    providers: [
        provideZoneChangeDetection({ eventCoalescing: true }),
        provideRouter(routes, withComponentInputBinding(), withViewTransitions()),
        provideHttpClient(withInterceptors([authInterceptor])),
        // Register the Lucide icon set used across the app. Only the icons listed
        // here ship to the client (tree-shaken). Reference them by name in templates:
        //   <ng-icon name="lucideLayoutDashboard" />
        provideIcons({
            lucideActivity, lucideArrowRight, lucideArrowUpRight, lucideBell, lucideBoxes,
            lucideCalendar, lucideCalendarDays, lucideCheck, lucideChevronDown, lucideCircleAlert,
            lucideCircleCheck, lucideCircleX, lucideClock, lucideEye, lucideEyeOff, lucideHash,
            lucideInbox, lucideInfo, lucideKeyRound, lucideLayoutDashboard, lucideLock, lucideLockKeyhole,
            lucideLogOut, lucideMail, lucideMenu, lucideMonitor, lucideMoon, lucideRefreshCw, lucideSearch,
            lucideSearchX, lucideSettings, lucideShield, lucideShieldCheck, lucideSparkles, lucideSun,
            lucideUserCog, lucideUserRound, lucideUsers, lucideX, lucideZap,
            lucideArrowLeft, lucideFlag, lucideFolderKanban, lucideHistory, lucideListTodo,
            lucideMessageSquare, lucidePaperclip, lucidePlus, lucideSend, lucideTrash2, lucideUserPlus,
        }),
    ],
};
