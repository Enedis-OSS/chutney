/*
 * SPDX-FileCopyrightText: 2017-2026 Enedis
 *
 * SPDX-License-Identifier: Apache-2.0
 *
 */

import '@angular/localize/init';
import { enableProdMode, APP_INITIALIZER, provideZoneChangeDetection, importProvidersFrom } from '@angular/core';
import { BrowserModule, bootstrapApplication } from '@angular/platform-browser';

import { environment } from '@env/environment';
import { provideTranslateService, provideMissingTranslationHandler, TranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { DefaultMissingTranslationHandler } from '@core/initializer/app.translate.factory';
import { BsModalService, ModalModule } from 'ngx-bootstrap/modal';
import { themeInitializer } from '@core/initializer/theme.initializer';
import { ThemeService } from '@core/theme/theme.service';
import { provideHttpClient, withXhr, withInterceptorsFromDi, HTTP_INTERCEPTORS } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { OAuthModule } from 'angular-oauth2-oidc';
import { AppComponent } from './app/app.component';
import { provideRouter, withHashLocation } from '@angular/router';
import { appRoutes } from './app/app.routes';
import { authAppInitializerFactory } from '@core/services/auth.app.initializer.factory';
import { SsoService } from '@core/services/sso.service';
import { DROPDOWN_SETTINGS, DropdownSettings } from '@core/model/dropdown-settings';
import { OAuth2ContentTypeInterceptor } from '@core/services/oauth2-content-type-interceptor.service';
import { AuthInterceptor, TokenInterceptor } from '@core/services/auth.interceptor';

if (environment.production) {
  enableProdMode();
}

bootstrapApplication(AppComponent, {
    providers: [
        importProvidersFrom(
        BrowserModule, BrowserAnimationsModule, CommonModule,
        FormsModule, ModalModule, NgbModule,
        OAuthModule.forRoot()),
        provideRouter(
            appRoutes,
            withHashLocation()
        ),
        provideTranslateService({
            loader: provideTranslateHttpLoader({
                prefix: 'assets/i18n/',
                suffix: '.json'
            }),
            missingTranslationHandler: provideMissingTranslationHandler(DefaultMissingTranslationHandler)
        }),
        BsModalService,
        {
            provide: APP_INITIALIZER,
            useFactory: themeInitializer,
            deps: [ThemeService],
            multi: true
        },
        { provide: APP_INITIALIZER, useFactory: authAppInitializerFactory, deps: [TranslateService, SsoService], multi: true },
        { provide: DROPDOWN_SETTINGS, useClass: DropdownSettings },
        { provide: HTTP_INTERCEPTORS, useClass: OAuth2ContentTypeInterceptor, multi: true },
        { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
        { provide: HTTP_INTERCEPTORS, useClass: TokenInterceptor, multi: true },

        provideHttpClient(withXhr(), withInterceptorsFromDi()),
        provideZoneChangeDetection(),
        provideAnimationsAsync()
    ]
})
  .catch(err => console.error(err));
