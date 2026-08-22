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

import ModalView from 'views/modal';
import Model from 'model';
const logger = console;

// noinspection JSUnusedGlobalSymbols
export default class TwoFactorSmsModalView extends ModalView {

    template = 'user-security/modals/two-factor-sms'

    className = 'dialog dialog-record'

    shortcutKeys = {
        'Control+Enter': 'apply',
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.addActionHandler('sendCode', () => this.actionSendCode());

        this.buttonList = [
            {
                name: 'apply',
                label: 'Apply',
                style: 'danger',
                hidden: true,
                onClick: () => this.actionApply(),
            },
            {
                name: 'cancel',
                label: 'Cancel',
            },
        ];

		logger.debug(`setup(): this.buttonList → ${this.buttonList}`);
        this.headerHtml = '&nbsp';

        const codeLength = this.getConfig().get('auth2FASmsCodeLength') || 7;
		logger.debug(`setup(): codeLength → ${codeLength}`);
		logger.debug(`setup(): this.headerHtml → ${this.headerHtml}`);

        const model = new Model();
		logger.debug(`setup(): model → ${model}`);

        model.name = 'UserSecurity';
		logger.debug(`setup(): model.name → ${model.name}`);

        model.set('phoneNumber', null);

        model.setDefs({
            fields: {
                'code': {
                    type: 'varchar',
                    required: true,
                    maxLength: codeLength,
                },
                'phoneNumber': {
                    type: 'enum',
                    required: true,
                },
            }
        });

        this.internalModel = model;

        this.wait(
            Espo.Ajax
                .postRequest('UserSecurity/action/getTwoFactorUserSetupData', {
                    id: this.model.id,
                    password: this.model.get('password'),
                    auth2FAMethod: this.model.get('auth2FAMethod'),
                    reset: this.options.reset,
                })
                .then(data => {
                    this.phoneNumberList = data.phoneNumberList;

                    this.createView('record', 'views/record/edit-for-modal', {
                        scope: 'None',
                        selector: '.record',
                        model: model,
                        detailLayout: [
                            {
                                rows: [
                                    [
                                        {
                                            name: 'phoneNumber',
                                            labelText: this.translate('phoneNumber', 'fields', 'User'),
                                        },
                                        false
                                    ],
                                    [
                                        {
                                            name: 'code',
                                            labelText: this.translate('Code', 'labels', 'User'),
                                        },
                                        false
                                    ],
                                ]
                            }
                        ],
                    }, view => {
                        view.setFieldOptionList('phoneNumber', this.phoneNumberList);

                        if (this.phoneNumberList.length) {
							logger.debug(`setup(): this.phoneNumberList → ${this.phoneNumberList}`);
                            model.set('phoneNumber', this.phoneNumberList[0]);
                        }

                        view.hideField('code');
                    });
                })
        );
		logger.debug('<<< Exiting setup()');
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        this.$sendCode = this.$el.find('[data-action="sendCode"]');

        this.$pInfo = this.$el.find('p.p-info');
        this.$pButton = this.$el.find('p.p-button');
        this.$pInfoAfter = this.$el.find('p.p-info-after');
		logger.debug('<<< Exiting afterRender()');
    }

    actionSendCode() {
		logger.debug('>>> Entering actionSendCode()');
        this.$sendCode.attr('disabled', 'disabled').addClass('disabled');

        Espo.Ajax
            .postRequest('TwoFactorSms/action/sendCode', {
                id: this.model.id,
                phoneNumber: this.internalModel.get('phoneNumber'),
            })
            .then(() => {
                this.showActionItem('apply');

                this.$pInfo.addClass('hidden');
                this.$pButton.addClass('hidden');
                this.$pInfoAfter.removeClass('hidden');

                this.getRecordView().setFieldReadOnly('phoneNumber');
                this.getRecordView().showField('code');
            })
            .catch(() => {
                this.$sendCode.removeAttr('disabled').removeClass('disabled');
            });
			logger.debug('<<< Exiting actionSendCode()');
    }

    /**
     * @return {import('views/record/edit').default}
     */
    getRecordView() {
		logger.debug('>>> Entering getRecordView()');
		logger.debug('<<< Exiting getRecordView()');
        return this.getView('record');
    }

    actionApply() {
		logger.debug('>>> Entering actionApply()');
        const data = this.getRecordView().processFetch();

		logger.debug(`actionApply(): data → ${data}`);
        if (!data) {
            return;
        }

        this.model.set('code', data.code);

        this.hideActionItem('apply');
        this.hideActionItem('cancel');

        Espo.Ui.notify(this.translate('pleaseWait', 'messages'));

        this.model.save()
            .then(() => {
                Espo.Ui.notify(false);

                this.trigger('done');
            })
            .catch(() => {
                this.showActionItem('apply');
				logger.error('Exception in actionApply()');
                this.showActionItem('cancel');
            });
			logger.debug('<<< Exiting actionApply()');
    }
}
