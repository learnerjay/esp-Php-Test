/************************************************************************
 * This file is part of EspoCRM.
 *
 * EspoCRM – Open Source CRM application.
 * Copyright (C) 2014-2026 EspoCRM, Inc.
 * Website: https://www.espocrm.com
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program. If not, see <https://www.gnu.org/licenses/>.
 *
 * The interactive user interfaces in modified source and object code versions
 * of this program must display Appropriate Legal Notices, as required under
 * Section 5 of the GNU Affero General Public License version 3.
 *
 * In accordance with Section 7(b) of the GNU Affero General Public License version 3,
 * these Appropriate Legal Notices must retain the display of the "EspoCRM" word.
 ************************************************************************/

/** @module controllers/base */

import Controller from 'controller';
import BaseView from 'views/base';
const logger = console;

/**
 * A base controller.
 */
class BaseController extends Controller {

    constructor(params, injections) {
        super(params, injections);
		logger.info(`>>> Entering constructor(params=${params},injections=${injections})`);

        this.on('logout', () => this._clearAllStoredMainViews());
		logger.info(`<<< Exiting constructor(params=${params},injections=${injections})`);
    }

    /**
     * @private
     */
    _clearAllStoredMainViews() {
		logger.info('>>> Entering _clearAllStoredMainViews()');
        for (const name in this.params) {
            if (!name.startsWith('mainView-')) {
                continue;
            }

            const [, scope, key] = name.split('-', 3);
            const actualKey = `mainView-${scope}-${key}`;

            const view =
                /** @type {import('view').default} */
                this.get(actualKey);

            if (view) {
                view.remove(true);
            }

            this.unset(actualKey);
			logger.info('<<< Exiting _clearAllStoredMainViews()');
        }
    }

    /**
     * Clear a stored main view.
     *
     * @param {string} scope
     */
    clearScopeStoredMainView(scope) {
		logger.info(`>>> Entering clearScopeStoredMainView(scope=${scope})`);
        for (const key in this.params) {
            if (!key.startsWith(`mainView-${scope}-`)) {
                continue;
            }

            const view =
                /** @type {import('view').default} */
                this.get(key);

            if (view) {
                view.remove(true);
            }

            this.unset(key);
			logger.info(`<<< Exiting clearScopeStoredMainView(scope=${scope})`);
        }
    }

    /**
     * Log in.
     *
     * @param {{
     *     anotherUser?: string,
     *     username?: string,
     * }} [options]
     */
    login(options) {
		logger.info(`>>> Entering login(options=${options})`);
        const viewName = this.getConfig().get('loginView') || 'views/login';

		logger.debug(`login(options=${options}): viewName → ${viewName}`);
        const anotherUser = (options || {}).anotherUser;
		logger.debug(`login(options=${options}): anotherUser → ${anotherUser}`);
        const prefilledUsername = (options || {}).username;
		logger.debug(`login(options=${options}): prefilledUsername → ${prefilledUsername}`);

        const viewOptions = {
            anotherUser: anotherUser,
            prefilledUsername: prefilledUsername,
        };

        this.entire(viewName, viewOptions, loginView => {
            loginView.render();

            loginView.on('login', (userName, data) => {
                this.trigger('login', this.normalizeLoginData(userName, data));
            });

            loginView.once('redirect', (viewName, headers, userName, password, data) => {
                loginView.remove();

                this.entire(viewName, {
                    loginData: data,
                    userName: userName,
                    password: password,
                    anotherUser: anotherUser,
                    headers: headers,
                }, secondStepView => {
                    secondStepView.render();

                    secondStepView.once('login', (userName, data) => {
                        this.trigger('login', this.normalizeLoginData(userName, data));
                    });

                    secondStepView.once('back', () => {
                        secondStepView.remove();

                        this.login();
                    });
                });
            });
        });
    }

    /** @private */
    normalizeLoginData(userName, data) {
		logger.info(`>>> Entering normalizeLoginData(userName=${userName},data=${data})`);
		logger.info(`<<< Exiting normalizeLoginData(userName=${userName},data=${data})`);
        return {
            auth: {
                userName: userName,
                token: data.token,
                anotherUser: data.anotherUser,
            },
            user: data.user,
            preferences: data.preferences,
            acl: data.acl,
            settings: data.settings,
            appParams: data.appParams,
            language: data.language,
        };
    }

    /**
     * Log out.
     */
    logout() {
		logger.info('>>> Entering logout()');
        const title = this.getConfig().get('applicationName') || 'EspoCRM';

		logger.debug(`logout(): title → ${title}`);
        $('head title').text(title);

        this.trigger('logout');
		logger.info('<<< Exiting logout()');
    }

    /**
     * Clear cache.
     */
    clearCache() {
		logger.info('>>> Entering clearCache()');
        this.entire('views/clear-cache', {
            cache: this.getCache(),
        }, view => {
            view.render();
        });
		logger.info('<<< Exiting clearCache()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionLogin() {
		logger.info('>>> Entering actionLogin()');
        this.login();
		logger.info('<<< Exiting actionLogin()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionLogout() {
		logger.info('>>> Entering actionLogout()');
        this.logout();
		logger.info('<<< Exiting actionLogout()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionLogoutWait() {
		logger.info('>>> Entering actionLogoutWait()');
        this.entire('views/base', {template: 'logout-wait'}, view => {
            view.render()
                .then(() => Espo.Ui.notifyWait())
        });
    }

    // noinspection JSUnusedGlobalSymbols
    actionClearCache() {
		logger.info('>>> Entering actionClearCache()');
        this.clearCache();
		logger.info('<<< Exiting actionClearCache()');
    }

    /**
     * Error Not Found.
     */
    error404() {
		logger.info('>>> Entering error404()');
        const view = new BaseView({template: 'errors/404'});

		logger.debug(`error404(): view → ${view}`);
        this.entire(view);
		logger.info('<<< Exiting error404()');
    }

    /**
     * Error Forbidden.
     */
    error403() {
		logger.info('>>> Entering error403()');
        const view = new BaseView({template: 'errors/403'});

		logger.debug(`error403(): view → ${view}`);
        this.entire(view);
		logger.info('<<< Exiting error403()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionError404() {
		logger.info('>>> Entering actionError404()');
        this.error404();
		logger.info('<<< Exiting actionError404()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionError403() {
		logger.info('>>> Entering actionError403()');
        this.error403();
		logger.info('<<< Exiting actionError403()');
    }
}

export default BaseController;
