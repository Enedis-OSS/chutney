/*
 * SPDX-FileCopyrightText: 2017-2026 Enedis
 *
 * SPDX-License-Identifier: Apache-2.0
 *
 */

import { TestBed, waitForAsync } from '@angular/core/testing';
import { AppComponent } from './app.component';
import { configureCommonTestingModule } from './testing/translate-testing.module';

describe('AppComponent', () => {
  beforeEach(waitForAsync(() => {
    TestBed.resetTestingModule();
    configureCommonTestingModule({
      imports: [
        AppComponent
      ]
    }).compileComponents();
  }));
  it('should create the app', () => {

    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.debugElement.componentInstance;
    expect(app).toBeTruthy();
  });
});
