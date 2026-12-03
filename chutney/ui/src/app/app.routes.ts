/*
 * SPDX-FileCopyrightText: 2017-2026 Enedis
 *
 * SPDX-License-Identifier: Apache-2.0
 *
 */

import { Routes } from '@angular/router';

import { LoginComponent } from '@core/components/login/login.component';
import { Authorization } from '@model';
import { ParentComponent } from '@core/components/parent/parent.component';
import { ChutneyMainHeaderComponent } from '@shared/components/layout/header/chutney-main-header.component';
import { ChutneyLeftMenuComponent } from '@shared/components/layout/left-menu/chutney-left-menu.component';
import { featuresGuard } from '@core/guards/features.guard';
import { authGuard } from '@core/guards';
import { featuresResolver } from '@core/feature/features.resolver';

export const appRoutes: Routes = [
    {path: 'login', component: LoginComponent},
    {path: 'login/:action', component: LoginComponent},
    {
        path: '', component: ParentComponent,
        canActivate: [authGuard],
        resolve: {'features': featuresResolver},
        children: [
            {path: '', component: ChutneyMainHeaderComponent, outlet: 'header'},
            {path: '', component: ChutneyLeftMenuComponent, outlet: 'left-side-bar'},
            {path: '', redirectTo: '/scenario', pathMatch: 'full'},
            {
                path: 'scenario',
                loadChildren: () => import('./modules/scenarios/scenario.routes').then(m => m.scenarioRoute),
                canActivate: [authGuard],
                data: {'authorizations': [Authorization.SCENARIO_READ, Authorization.EXECUTION_READ]}
            },
            {
                path: 'campaign',
                loadChildren: () => import('./modules/campaign/campaign.routes').then(m => m.CampaignRoute),
                canActivate: [authGuard],
                data: {'authorizations': [Authorization.CAMPAIGN_READ, Authorization.EXECUTION_READ]}
            },
            {
                path: 'dataset',
                loadChildren: () => import('./modules/dataset/dataset.routes').then(m => m.DatasetRoute),
                canActivate: [authGuard, featuresGuard], // add requiredAuthorizations
                data: {'authorizations': [Authorization.DATASET_READ]}
            },
            {
                path: 'execution',
                loadChildren: () => import('@modules/execution/execution.routes').then(m => m.ExecutionSearchRoute),
                canActivate: [authGuard],
                data: {'authorizations': [Authorization.EXECUTION_READ]}
            },
            {
                path: 'admin/vacuum',
                loadChildren: () => import('./modules/vacuum/vacuum.routes').then(m => m.VacuumRoute),
                canActivate: [authGuard],
                data: {'authorizations': [Authorization.ADMIN_ACCESS]}
            },
            {
                path: 'environments/names',
                loadChildren: () => import('./modules/environment/environments.routes').then(m => m.environmentsRoutes),
                canActivate: [authGuard],
                data: {'authorizations': [Authorization.ENVIRONMENT_READ]}
            },
            {
                path: 'environments/targets',
                loadChildren: () => import('./modules/target/targets.routes').then(m => m.targetsRoutes),
                canActivate: [authGuard],
                data: {'authorizations': [Authorization.TARGET_READ]}
            },
            {
                path: 'environments/variables',
                loadChildren: () => import('./modules/environment-variable/environment-variable.routes').then(m => m.routes),
                canActivate: [authGuard],
                data: {'authorizations': [Authorization.VARIABLE_READ]}
            },
            {
                path: 'tokens',
                loadChildren: () => import('./modules/tokens/tokens.routes').then(m => m.tokensRoutes),
                canActivate: [authGuard],
                data: {'authorizations': [Authorization.ADMIN_ACCESS, Authorization.CAMPAIGN_WRITE, Authorization.DATASET_WRITE, Authorization.DATASET_READ, Authorization.SCENARIO_WRITE, Authorization.SCENARIO_READ, Authorization.ENVIRONMENT_READ]}
            },
            {
                path: 'admin/agent',
                loadChildren: () => import('./modules/agent-network/agent-network.routes').then(m => m.AgentNetworkRoute),
                canActivate: [authGuard],
                data: {'authorizations': [Authorization.ADMIN_ACCESS]}
            },
            {
                path: 'admin/plugins',
                loadChildren: () => import('./modules/plugins/plugin-configuration.routes').then(m => m.PluginConfigurationRoute),
                canActivate: [authGuard],
                data: {'authorizations': [Authorization.ADMIN_ACCESS]}
            },
            {
                path: 'admin/roles',
                loadChildren: () => import('./modules/roles/roles.routes').then(m => m.RolesRoute),
                canActivate: [authGuard],
                data: {'authorizations': [Authorization.ADMIN_ACCESS]}
            },
            {
                path: 'admin/metrics',
                loadChildren: () => import('./modules/metrics/metrics.routes').then(m => m.MetricsRoute),
                canActivate: [authGuard],
                data: {'authorizations': [Authorization.ADMIN_ACCESS]}
            }
        ]
    },
    {path: '**', redirectTo: ''}

];
