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
import EditRecordView from 'views/record/edit';
import Model from 'model';
const logger = console;

export default class LeadCaptureFormView extends View {

    // language=Handlebars
    templateContent = `
        <div class="block-center-5 margin-top">
            {{#if isPosted}}
                <div class="panel paned-default">
                    <div class="panel-body">
                        <div class="complex-text">{{complexText successText}}</div>
                    </div>
                </div>
            {{else}}
                <div class="record">{{{record}}}</div>
                <div class="button-container center-align">
                    <button
                        class="btn btn-primary btn-x-wide"
                        data-action="submit"
                    >{{translate 'Submit'}}</button>
                </div>
            {{/if}}
        </div>
    `

    /**
     * @private
     * @type {boolean}
     */
    isPosted = false

    /**
     * @private
     * @type {boolean}
     */
    isPosting = false

    /**
     * @private
     * @type {HTMLElement}
     */
    submitButtonElement

    /**
     * @param {{
     *     formData: {
     *         requestUrl: string,
     *         detailLayout: module:views/record/detail~panelDefs[],
     *         fieldDefs: Record,
     *         metadata: Record,
     *         language: Record.<string, Record>,
     *         successText: string,
     *         text: string|null,
     *         config: Record,
     *         appParams: Record,
     *         captchaKey: boolean,
     *         isDark: boolean,
     *         title: string|null,
     *     },
     * }} options
     */
    constructor(options) {
        super();
		logger.debug(`>>> Entering constructor(options=${options})`);

        this.formData = options.formData;
		logger.debug(`constructor(options=${options}): this.formData → ${this.formData}`);
    }

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            isPosted: this.isPosted,
            successText: this.formData.successText,
        };
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.getMetadata().setData(this.formData.metadata);
        this.getConfig().setMultiple(this.formData.config);
        this.getHelper().appParams.setAll(this.formData.appParams);
        this.getHelper().fieldManager.defs = this.getMetadata().get('fields');
        this.getDateTime().setSettingsAndPreferences(this.getConfig(), this.getPreferences());

        if (this.formData.captchaKey) {
            // noinspection JSUnresolvedReference
            grecaptcha.ready(() => {
                // noinspection SpellCheckingInspection
                /** @type {HTMLElement|null} */
                const badge = document.querySelector('.grecaptcha-badge');
				logger.debug(`setup(): badge → ${badge}`);

                if (badge) {
                    badge.style.zIndex = '4';
                }
            });
        }

        for (const it in this.formData.language) {
            this.getLanguage().setScopeData(it, this.formData.language[it]);
        }

        this.model = new Model({}, {
            defs: {fields: this.formData.fieldDefs},
            entityType: 'Lead',
        });

        this.model.url = this.formData.requestUrl;

        const detailLayout = [
            ...(
                this.formData.text ?
                    [
                        {
                            noteText: this.formData.text,
                            noteStyle: 'default',
                            rows: [],
                        }
                    ] : []
            ),
            ...this.formData.detailLayout,
        ];

        this.recordView = new CustomEditView({
            model: this.model,
            detailLayout: detailLayout,
            sideView: null,
            bottomView: null,
            isWide: true,
            shortcutKeysEnabled: true,
            buttonsDisabled: true,
        });

        this.assignView('record', this.recordView, '.record');

        this.whenReady().then(() => this.initAutocomplete());

        this.listenTo(this.recordView, 'save', () => this.actionCreate());

        this.addActionHandler('submit', () => this.actionCreate());
		logger.debug('<<< Exiting setup()');
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        const subContainer = this.element.querySelector('.detail-button-container .sub-container');

		logger.debug(`afterRender(): subContainer → ${subContainer}`);
        if (subContainer) {
            subContainer.classList.add('sub-container-center-5');
        }

        this.submitButtonElement = this.element.querySelector('button[data-action="submit"]');
		logger.debug('<<< Exiting afterRender()');
    }

    async actionCreate() {
		logger.debug('>>> Entering actionCreate()');
        if (this.isPosting) {
            return;
        }

        if (this.recordView.validate()) {
            Espo.Ui.error(this.translate('Not valid'));

            return;
        }

        this.isPosting = true;

		logger.debug(`actionCreate(): this.isPosting → ${this.isPosting}`);
        this.recordView.disableActionItems();

        this.submitButtonElement.classList.add('disabled');
        this.submitButtonElement.setAttribute('disabled', 'disabled');

        Espo.Ui.notifyWait()

        const token = await this.processCaptcha();

        const headers = token ? {'X-Captcha-Token': token} : undefined;
		logger.debug(`actionCreate(): headers → ${headers}`);

        /** @type {{redirectUrl: string|null}} */
        let result;

        try {
            result = await Espo.Ajax.postRequest(this.model.url, this.model.attributes, {headers: headers});
        } catch (e) {
			logger.error('Exception in actionCreate():', e.message, e);
			logger.debug(`actionCreate(): result → ${result}`);
            this.recordView.enableActionItems();

            this.submitButtonElement.classList.remove('disabled');
            this.submitButtonElement.removeAttribute('disabled');

            this.isPosting = false;

            return;
        }

        Espo.Ui.notify();

        this.isPosted = true;
        this.isPosting = false;
		logger.debug(`actionCreate(): this.isPosted → ${this.isPosted}`);

        this.recordView.remove();

        await this.reRender();

        if (result.redirectUrl) {
            document.location.href = result.redirectUrl;
        }
		logger.debug('<<< Exiting actionCreate()');
    }

    /**
     * @return {Promise<string|null>}
     */
    async processCaptcha() {
		logger.debug('>>> Entering processCaptcha()');
        if (!this.formData.captchaKey) {
            return null;
        }

        return new Promise(resolve => {
            // noinspection JSUnresolvedReference
            grecaptcha.ready(async () => {
                // noinspection JSUnresolvedReference
                const token = await grecaptcha.execute(this.formData.captchaKey, {action: 'leadCaptureSubmit'});

                resolve(token);
            });
        })
		logger.debug('<<< Exiting processCaptcha()');
    }

    /**
     * @private
     */
    initAutocomplete() {
		logger.debug('>>> Entering initAutocomplete()');
        const emailAddressView = this.recordView.getFieldView('emailAddress');

		logger.debug(`initAutocomplete(): emailAddressView → ${emailAddressView}`);
        if (emailAddressView) {
            this.listenTo(emailAddressView, 'after:render', () => {
                /** @type {HTMLInputElement} */
                const element = emailAddressView.element.querySelector('input');

                if (element) {
                    element.autocomplete = 'email';
					logger.debug(`initAutocomplete(): element.autocomplete → ${element.autocomplete}`);
                }
            });
        }

        const phoneNumberView = this.recordView.getFieldView('phoneNumber');
		logger.debug(`initAutocomplete(): phoneNumberView → ${phoneNumberView}`);

        if (phoneNumberView) {
            this.listenTo(phoneNumberView, 'after:render', () => {
                /** @type {HTMLInputElement} */
                const element = phoneNumberView.element.querySelector('input');

                if (element) {
                    element.autocomplete = 'tel';
                }
            });
        }

        const nameView = this.recordView.getFieldView('name');
		logger.debug(`initAutocomplete(): nameView → ${nameView}`);

        this.listenTo(nameView, 'after:render', () => {
            /** @type {HTMLInputElement} */
            const elementFirst = nameView.element.querySelector('input[data-name="firstName"]');
			logger.debug(`initAutocomplete(): elementFirst → ${elementFirst}`);

            if (elementFirst) {
                elementFirst.autocomplete = 'given-name';
				logger.debug(`initAutocomplete(): elementFirst.autocomplete → ${elementFirst.autocomplete}`);
            }

            /** @type {HTMLInputElement} */
            const elementLast = nameView.element.querySelector('input[data-name="lastName"]');
			logger.debug(`initAutocomplete(): elementLast → ${elementLast}`);

            if (elementLast) {
                elementLast.autocomplete = 'family-name';
				logger.debug(`initAutocomplete(): elementLast.autocomplete → ${elementLast.autocomplete}`);
            }
        });

        const firstName = this.recordView.getFieldView('firstName');
		logger.debug(`initAutocomplete(): firstName → ${firstName}`);

        if (firstName) {
            this.listenTo(firstName, 'after:render', () => {
                /** @type {HTMLInputElement} */
                const element = firstName.element.querySelector('input');

                if (element) {
                    element.autocomplete = 'given-name';
                }
            });
        }

        const lastName = this.recordView.getFieldView('lastName');
		logger.debug(`initAutocomplete(): lastName → ${lastName}`);

        if (lastName) {
            this.listenTo(lastName, 'after:render', () => {
                /** @type {HTMLInputElement} */
                const element = lastName.element.querySelector('input');
				logger.debug(`initAutocomplete(): element → ${element}`);

                if (element) {
                    element.autocomplete = 'family-name';
					logger.debug('<<< Exiting initAutocomplete()');
                }
            });
        }
    }
}

class CustomEditView extends EditRecordView {

    handleShortcutKeyCtrlEnter(e) {
		logger.debug(`>>> Entering handleShortcutKeyCtrlEnter(e=${e})`);
        this.trigger('save');
		logger.debug(`<<< Exiting handleShortcutKeyCtrlEnter(e=${e})`);
    }
}
