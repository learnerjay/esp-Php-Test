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

/** @module views/login */

import View from 'view';
import Base64 from 'js-base64';
import $ from 'jquery';
const logger = console;

class LoginView extends View {

    /** @inheritDoc */
    template = 'login'

    /** @inheritDoc */
    views = {
        footer: {
            fullSelector: 'body > footer',
            view: 'views/site/footer',
        },
    }

    /**
     * @type {string|null}
     * @private
     */
    anotherUser = null

    /** @private */
    isPopoverDestroyed = false

    /**
     * @type {module:handlers/login}
     * @private
     */
    handler = null

    /**
     * @type {boolean}
     * @private
     */
    fallback = false

    /**
     * @type {string|null}
     * @private
     */
    method = null

    /** @inheritDoc */
    events = {
        /** @this LoginView */
        'submit #login-form': function (e) {
			logger.debug('>>> Entering function()');
            e.preventDefault();

            this.login();
			logger.debug('<<< Exiting function()');
        },
        /** @this LoginView */
        'click #sign-in': function () {
            this.signIn();
        },
        /** @this LoginView */
        'click a[data-action="passwordChangeRequest"]': function () {
            this.showPasswordChangeRequest();
        },
        /** @this LoginView */
        'click a[data-action="showFallback"]': function () {
            this.showFallback();
        },
        /** @this LoginView */
        'keydown': function (e) {
            if (Espo.Utils.getKeyFromKeyEvent(e) === 'Control+Enter') {
                e.preventDefault();

                if (
                    this.handler &&
                    (!this.fallback || !this.$username.val())
                ) {
                    this.signIn();

                    return;
                }

                this.login();
            }
        },
    }

    /** @inheritDoc */
    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            logoSrc: this.getLogoSrc(),
            showForgotPassword: this.getConfig().get('passwordRecoveryEnabled'),
            anotherUser: this.anotherUser,
            hasSignIn: !!this.handler,
            hasFallback: !!this.handler && this.fallback,
            method: this.method,
            signInText: this.signInText,
            logInText: this.logInText,
        };
    }

    /** @inheritDoc */
    setup() {
		logger.debug('>>> Entering setup()');
        this.addActionHandler('toggleShowPassword', () => this.toggleShowPassword());

        this.anotherUser = this.options.anotherUser || null;

		logger.debug(`setup(): this.anotherUser → ${this.anotherUser}`);
        const loginData = this.getConfig().get('loginData') || {};
		logger.debug(`setup(): loginData → ${loginData}`);

        this.fallback = !!loginData.fallback;
        this.method = loginData.method;
		logger.debug(`setup(): this.fallback → ${this.fallback}`);

        if (loginData.handler) {
			logger.debug(`setup(): this.method → ${this.method}`);
            this.wait(
                Espo.loader
                    .requirePromise(loginData.handler)
                    .then(Handler => {
                        this.handler = new Handler(this, loginData.data || {});
                    })
            );

            this.signInText = this.getLanguage().has(this.method, 'signInLabels', 'Global') ?
                this.translate(this.method, 'signInLabels') :
                this.translate('Sign in');
        }

        this.wait(this.getHelper().processSetupHandlers(this, 'login'));

        if (this.getLanguage().has('Log in', 'labels', 'Global')) {
            this.logInText = this.translate('Log in');
        }

        this.logInText = this.getLanguage().has('Log in', 'labels', 'Global') ?
            this.translate('Log in') :
            this.translate('Login');
			logger.debug('<<< Exiting setup()');
    }

    /**
     * @private
     * @return {string}
     */
    getLogoSrc() {
		logger.debug('>>> Entering getLogoSrc()');
        const companyLogoId = this.getConfig().get('companyLogoId');

		logger.debug(`getLogoSrc(): companyLogoId → ${companyLogoId}`);
        if (!companyLogoId) {
            return this.getBasePath() +
                (this.getConfig().get('logoSrc') || 'client/img/logo.svg');
        }

		logger.debug('<<< Exiting getLogoSrc()');
        return this.getBasePath() + '?entryPoint=LogoImage&id=' + companyLogoId;
    }

    /** @inheritDoc */
    afterRender() {
		logger.debug('>>> Entering afterRender()');
        this.$submit = this.$el.find('#btn-login');
        this.$signIn = this.$el.find('#sign-in');
        this.$username = this.$el.find('#field-userName');
        this.$password = this.$el.find('#field-password');

        if (this.options.prefilledUsername) {
            this.$username.val(this.options.prefilledUsername);
        }

        if (this.handler) {
            this.$username.closest('.cell').addClass('hidden');
            this.$password.closest('.cell').addClass('hidden');
            this.$submit.closest('.cell').addClass('hidden');
			logger.debug('<<< Exiting afterRender()');
        }
    }

    /** @private */
    signIn() {
		logger.debug('>>> Entering signIn()');
        this.disableForm();

        this.handler
            .process()
            .then(headers => {
                this.proceed(headers, this.options.prefilledUsername);
            })
            .catch(() => {
                this.undisableForm();
            })
			logger.debug('<<< Exiting signIn()');
    }

    /** @private */
    login() {
		logger.debug('>>> Entering login()');
        let authString;
        let userName = this.$username.val();
		logger.debug(`login(): userName → ${userName}`);
        const password = this.$password.val();

        const trimmedUserName = userName.trim();
		logger.debug(`login(): trimmedUserName → ${trimmedUserName}`);

        if (trimmedUserName !== userName) {
            this.$username.val(trimmedUserName);

            userName = trimmedUserName;
        }

        if (userName === '') {
            this.processEmptyUsername();

            return;
        }

        this.disableForm();

        try {
            authString = Base64.encode(userName  + ':' + password);
        }
        catch (e) {
			logger.error('Exception in login():', e.message, e);
			logger.debug(`login(): authString → ${authString}`);
            Espo.Ui.error(this.translate('Error') + ': ' + e.message, true);

            this.undisableForm();

            throw e;
        }

        const headers = {
            'Authorization': 'Basic ' + authString,
            'Espo-Authorization': authString,
        };

        this.proceed(headers, userName, password);
		logger.debug('<<< Exiting login()');
    }

    /**
     * @private
     * @param {Object.<string, string>} headers
     * @param {string} [userName]
     * @param {string} [password]
     */
    proceed(headers, userName, password) {
        headers = Espo.Utils.clone(headers);

        const initialHeaders = Espo.Utils.clone(headers);

        headers['Espo-Authorization-By-Token'] = 'false';
        headers['Espo-Authorization-Create-Token-Secret'] = 'true';

        if (this.anotherUser !== null) {
            headers['X-Another-User'] = this.anotherUser;
        }

        this.notifyLoading();

        Espo.Ajax
            .getRequest('App/user', null, {
                login: true,
                headers: headers,
            })
            .then(data => {
                Espo.Ui.notify(false);

                this.triggerLogin(userName, data);
            })
            .catch(xhr => {
                this.undisableForm();

                if (xhr.status === 401) {
                    const data = xhr.responseJSON || {};
                    const statusReason = xhr.getResponseHeader('X-Status-Reason');

                    if (statusReason === 'second-step-required') {
                        xhr.errorIsHandled = true;
                        this.onSecondStepRequired(initialHeaders, userName, password, data);

                        return;
                    }

                    if (statusReason === 'error') {
                        this.onError();

                        return;
                    }

                    this.onWrongCredentials();
                }
            });
    }

    /**
     * Trigger login to proceed to the application.
     *
     * @private
     * @param {string|null} userName A username.
     * @param {Object.<string, *>} data Data returned from the `App/user` request.
     */
    triggerLogin(userName, data) {
		logger.debug(`>>> Entering triggerLogin(userName=${userName},data=${data})`);
        if (this.anotherUser) {
            data.anotherUser = this.anotherUser;
			logger.debug(`triggerLogin(userName=${userName},data=${data}): data.anotherUser → ${data.anotherUser}`);
        }

        if (!userName) {
            userName = (data.user || {}).userName;
        }

		logger.debug(`triggerLogin(userName=${userName},data=${data}): userName → ${userName}`);
        this.trigger('login', userName, data);
		logger.debug(`<<< Exiting triggerLogin(userName=${userName},data=${data})`);
    }

    /** @private */
    processEmptyUsername() {
		logger.debug('>>> Entering processEmptyUsername()');
        this.isPopoverDestroyed = false;

        const $el = this.$username;
		logger.debug(`processEmptyUsername(): this.isPopoverDestroyed → ${this.isPopoverDestroyed}`);

        const message = this.getLanguage().translate('userCantBeEmpty', 'messages', 'User');
		logger.debug(`processEmptyUsername(): message → ${message}`);

        $el
            .popover({
                placement: 'bottom',
                container: 'body',
                content: message,
                trigger: 'manual',
            })
            .popover('show');

        const $cell = $el.closest('.form-group');

        $cell.addClass('has-error');

        $el.one('mousedown click', () => {
            $cell.removeClass('has-error');

            if (this.isPopoverDestroyed) {
                return;
            }

            $el.popover('destroy');

            this.isPopoverDestroyed = true;
        });
		logger.debug('<<< Exiting processEmptyUsername()');
    }

    /** @private */
    disableForm() {
		logger.debug('>>> Entering disableForm()');
        this.$submit.addClass('disabled').attr('disabled', 'disabled');
        this.$signIn.addClass('disabled').attr('disabled', 'disabled');
		logger.debug('<<< Exiting disableForm()');
    }

    /** @private */
    undisableForm() {
		logger.debug('>>> Entering undisableForm()');
        this.$submit.removeClass('disabled').removeAttr('disabled');
        this.$signIn.removeClass('disabled').removeAttr('disabled');
		logger.debug('<<< Exiting undisableForm()');
    }

    /**
     * @private
     * @param {Object.<string, string>} headers
     * @param {string} userName
     * @param {string} password
     * @param {Object.<string, *>} data
     */
    onSecondStepRequired(headers, userName, password, data) {
        const view = data.view || 'views/login-second-step';

        this.trigger('redirect', view, headers, userName, password, data);
    }

    /** @private */
    onError() {
		logger.debug('>>> Entering onError()');
        this.onFail('loginError');
		logger.debug('<<< Exiting onError()');
    }

    /** @private */
    onWrongCredentials() {
		logger.debug('>>> Entering onWrongCredentials()');
        const msg = this.handler ?
            'failedToLogIn' :
            'wrongUsernamePassword';

        this.onFail(msg);
		logger.debug('<<< Exiting onWrongCredentials()');
    }

    /** @private */
    onFail(msg) {
		logger.debug(`>>> Entering onFail(msg=${msg})`);
        const $cell = $('#login .form-group');

        $cell.addClass('has-error');

        this.$el.one('mousedown click', () => {
            $cell.removeClass('has-error');
        });

        Espo.Ui.error(this.translate(msg, 'messages', 'User'));
		logger.debug(`<<< Exiting onFail(msg=${msg})`);
    }

    /** @private */
    showFallback() {
		logger.debug('>>> Entering showFallback()');
        this.$el.find('[data-action="showFallback"]').addClass('hidden');

        this.$el.find('.panel-body').addClass('fallback-shown');

        this.$username.closest('.cell').removeClass('hidden');
        this.$password.closest('.cell').removeClass('hidden');
        this.$submit.closest('.cell').removeClass('hidden');
		logger.debug('<<< Exiting showFallback()');
    }

    /** @private */
    notifyLoading() {
		logger.debug('>>> Entering notifyLoading()');
        Espo.Ui.notifyWait();
		logger.debug('<<< Exiting notifyLoading()');
    }

    /** @private */
    showPasswordChangeRequest() {
		logger.debug('>>> Entering showPasswordChangeRequest()');
        this.notifyLoading();

        this.createView('passwordChangeRequest', 'views/modals/password-change-request', {
            url: window.location.href,
        }, view => {
            view.render();

            Espo.Ui.notify(false);
        });
		logger.debug('<<< Exiting showPasswordChangeRequest()');
    }

    /**
     * @private
     */
    toggleShowPassword() {
		logger.debug('>>> Entering toggleShowPassword()');
        const input = this.element.querySelector('[id="field-password"]');
        const button = this.element.querySelector('[data-action="toggleShowPassword"]');
		logger.debug(`toggleShowPassword(): input → ${input}`);
		logger.debug(`toggleShowPassword(): button → ${button}`);
        const icon = button.children[0];

        if (!(input instanceof HTMLInputElement)) {
            return;
        }

        if (input.type === 'password') {
            input.type = 'text';
			logger.debug(`toggleShowPassword(): input.type → ${input.type}`);

            //button.classList.remove('text-soft');
            //button.classList.add('text-primary');

            icon.classList.remove('fa-eye');
            icon.classList.add('fa-eye-slash');
        } else {
            input.type = 'password';

            //button.classList.remove('text-primary');
            //button.classList.add('text-soft');

            icon.classList.remove('fa-eye-slash');
            icon.classList.add('fa-eye');
        }


        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
		logger.debug('<<< Exiting toggleShowPassword()');
    }
}

export default LoginView;
