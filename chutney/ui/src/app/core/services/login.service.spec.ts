/*
 * SPDX-FileCopyrightText: 2017-2026 Enedis
 *
 * SPDX-License-Identifier: Apache-2.0
 *
 */

import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { MissingTranslationHandler, provideMissingTranslationHandler, provideTranslateService, TranslateLoader, TranslateService } from '@ngx-translate/core';

import { DefaultMissingTranslationHandler, loadTranslations } from '@core/initializer/app.translate.factory';
import { LoginService } from './login.service';
import { SsoService } from './sso.service';

import { firstValueFrom, of } from 'rxjs';

import {TRANSLATIONS_FR} from '../../../assets/i18n/i18n.spec';
import {TRANSLATIONS_EN} from '../../../assets/i18n/i18n.spec';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

describe('LoginService', () => {

    const routerStub = {
        navigate: jasmine.createSpy('navigate'),
        navigateByUrl: jasmine.createSpy('navigateByUrl'),
        url: '/'
    };

    const ssoServiceStub = {
        accessToken: null,
        get accessTokenValid() {
            return false;
        }
    };

    const encodeToken = (payload: object) => `header.${btoa(JSON.stringify(payload))}.signature`;

    const expiredToken = encodeToken({
        sub: 'jdoe',
        iat: 0,
        exp: 1,
        authorizations: []
    });

    const mockTranslateLoader: TranslateLoader = {
        getTranslation: (lang: string) => of(lang === 'fr' ? TRANSLATIONS_FR : TRANSLATIONS_EN)
    };

    beforeEach(async () => {
        localStorage.clear();
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({
            providers: [
                LoginService,
                {provide: Router, useValue: routerStub},
                {provide: SsoService, useValue: ssoServiceStub},
                provideHttpClient(),
                provideTranslateService({
                            loader: {
                                provide: TranslateLoader,
                                useValue: mockTranslateLoader
                            },
                            missingTranslationHandler: provideMissingTranslationHandler(
                                DefaultMissingTranslationHandler
                            )
                })
            ]
        });
        // bootstrap the translations the way the app initializer does, before the service is created
        await loadTranslations(TestBed.inject(TranslateService));
        await firstValueFrom(TestBed.inject(TranslateService).use('en'));
    });

    afterEach(() => localStorage.clear());

    it('should translate the session expired message when the language is already loaded', () => {
        const loginService = TestBed.inject(LoginService);
        localStorage.setItem('jwt', expiredToken);

        loginService.isAuthorized('/scenario', {} as any, {} as any).subscribe();

        expect(loginService.connectionErrorMessage).toBe(TRANSLATIONS_EN['login']['expired']);
    });

    it('should translate the sso user not found message when the language is already loaded', () => {
        const loginService = TestBed.inject(LoginService);

        expect(loginService.ssoUserNotFoundMessage).toBe(TRANSLATIONS_EN['login']['sso']['userNotFound']);
    });

    it('should update translated messages when the language changes', async () => {
        const loginService = TestBed.inject(LoginService);
        const translateService = TestBed.inject(TranslateService);

        await firstValueFrom(translateService.use('fr'));

        expect(loginService.ssoUserNotFoundMessage)
            .toBe(TRANSLATIONS_FR['login']['sso']['userNotFound']);
    });
});
