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

import View from 'view';
import Base64 from 'js-base64';
import $ from 'jquery';
const logger = console;

class LoginSecondStepView extends View {

    /** @inheritDoc */
    template = 'login-second-step'

    /** @inheritDoc */
    views =  {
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

    /**
     * Response from the first step.
     *
     * @type {Object.<string, *>}
     * @private
     */
    loginData =  null

    /**
     * Headers composed in the first step.
     *
     * @type {Object.<string, string>}
     * @private
     */
    headers =  null

    /** @private */
    isPopoverDestroyed =  false

    /** @inheritDoc */
    events = {
        /** @this LoginSecondStepView */
        'submit #login-form': function (e) {
			logger.debug('>>> Entering function()');
            e.preventDefault();

            this.send();
			logger.debug('<<< Exiting function()');
        },
        /** @this LoginSecondStepView */
        'click [data-action="backToLogin"]': function () {
            this.trigger('back');
        },
        /** @this LoginSecondStepView */
        'keydown': function (e) {
            if (Espo.Utils.getKeyFromKeyEvent(e) === 'Control+Enter') {
                e.preventDefault();

                this.send();
            }
        },
    }

    /** @inheritDoc */
    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            message: this.message,
        };
    }

    /** @inheritDoc */
    setup() {
		logger.debug('>>> Entering setup()');
        this.message = this.translate(this.options.loginData.message, 'messages', 'User');
        this.anotherUser = this.options.anotherUser || null;
        this.headers = this.options.headers || {};
        this.loginData = this.options.loginData;
		logger.debug(`setup(): headers → ${headers}`);
    }

    /** @inheritDoc */
    afterRender() {
		logger.debug('>>> Entering afterRender()');
        this.$code = $('[data-name="field-code"]');
        this.$submit = this.$el.find('#btn-send');

        this.$code.focus();
		logger.debug('<<< Exiting afterRender()');
    }

    /** @private */
    send() {
		logger.debug('>>> Entering send()');
        const code = this.$code.val().trim().replace(/\s/g, '');

		logger.debug(`send(): code → ${code}`);
        const userName = this.options.userName;
		logger.debug(`send(): userName → ${userName}`);
        const token = this.loginData.token;
        const headers = Espo.Utils.clone(this.headers);
		logger.debug(`send(): headers → ${headers}`);

        if (code === '') {
            this.processEmptyCode();

            return;
        }

        this.disableForm();

        if (userName && token) {
            const authString = Base64.encode(userName + ':' + token);
			logger.debug(`send(): authString → ${authString}`);

            headers['Authorization'] = 'Basic ' + authString;
            headers['Espo-Authorization'] = authString;
        }

        headers['Espo-Authorization-Code'] = code;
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
				logger.error('Exception in send()');


                if (xhr.status === 401) {
                    const statusReason = xhr.getResponseHeader('X-Status-Reason');
					logger.debug(`send(): statusReason → ${statusReason}`);

                    if (statusReason === 'error') {
                        this.onError();

                        return;
                    }

                    this.onWrongCredentials();
                }
            });
			logger.debug('<<< Exiting send()');
    }

    /**
     * Trigger login to proceed to the application.
     *
     * @private
     * @param {string} userName A username.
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
    processEmptyCode() {
		logger.debug('>>> Entering processEmptyCode()');
        this.isPopoverDestroyed = false;

        const message = this.getLanguage().translate('codeIsRequired', 'messages', 'User');
		logger.debug(`processEmptyCode(): message → ${message}`);
		logger.debug(`processEmptyCode(): this.isPopoverDestroyed → ${this.isPopoverDestroyed}`);

        const $el = this.$code;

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
		logger.debug('<<< Exiting processEmptyCode()');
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
    onError() {
		logger.debug('>>> Entering onError()');
        this.onFail('loginError');
		logger.debug('<<< Exiting onError()');
    }

    /** @private */
    onWrongCredentials() {
		logger.debug('>>> Entering onWrongCredentials()');
        this.onFail('wrongCode');
		logger.debug('<<< Exiting onWrongCredentials()');
    }

    /** @private */
    notifyLoading() {
		logger.debug('>>> Entering notifyLoading()');
        Espo.Ui.notifyWait();
		logger.debug('<<< Exiting notifyLoading()');
    }

    /** @private */
    disableForm() {
		logger.debug('>>> Entering disableForm()');
        this.$submit.addClass('disabled').attr('disabled', 'disabled');
		logger.debug('<<< Exiting disableForm()');
    }

    /** @private */
    undisableForm() {
		logger.debug('>>> Entering undisableForm()');
        this.$submit.removeClass('disabled').removeAttr('disabled');
		logger.debug('<<< Exiting undisableForm()');
    }
}

// noinspection JSUnusedGlobalSymbols
export default LoginSecondStepView;
