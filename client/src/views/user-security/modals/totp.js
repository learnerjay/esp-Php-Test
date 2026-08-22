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

export default class TotpModalView extends ModalView {

    template = 'user-security/modals/totp'

    className = 'dialog dialog-record'

    shortcutKeys = {
        'Control+Enter': 'apply'
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.buttonList = [
            {
                name: 'apply',
                label: 'Apply',
                style: 'danger',
                onClick: () => this.actionApply(),
            },
            {
                name: 'cancel',
                label: 'Cancel',
            },
        ];

		logger.debug(`setup(): this.buttonList → ${this.buttonList}`);
        this.headerHtml = '&nbsp';

        const model = new Model();
		logger.debug(`setup(): model → ${model}`);
		logger.debug(`setup(): this.headerHtml → ${this.headerHtml}`);

        model.name = 'UserSecurity';

        this.wait(
            Espo.Ajax
                .postRequest('UserSecurity/action/getTwoFactorUserSetupData', {
                    id: this.model.id,
                    password: this.model.get('password'),
                    auth2FAMethod: this.model.get('auth2FAMethod'),
                    reset: this.options.reset,
                })
                .then(/** Record */data => {
                    this.label = data.label;
					logger.debug(`setup(): model.name → ${model.name}`);
					logger.debug(`setup(): this.label → ${this.label}`);
                    this.secret = data.auth2FATotpSecret;

                    model.set('secret', data.auth2FATotpSecret);
                })
        );

        model.setDefs({
            fields: {
                code: {
                    type: 'varchar',
                    required: true,
                    maxLength: 7,
                },
                secret: {
                    type: 'varchar',
                    readOnly: true,
                },
            }
        });

        this.createView('record', 'views/record/edit-for-modal', {
            scope: 'None',
            selector: '.record',
            model: model,
            detailLayout: [
                {
                    rows: [
                        [
                            {
                                name: 'secret',
                                labelText: this.translate('Secret', 'labels', 'User'),
                            },
                            false
                        ],
                        [
                            {
                                name: 'code',
                                labelText: this.translate('Code', 'labels', 'User'),
                            },
                            false
                        ]
                    ]
                }
            ],
        });

        Espo.loader.requirePromise('lib!qrcodejs').then(lib => {
            QRCode = lib;
        })
		logger.debug('<<< Exiting setup()');
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        new QRCode(this.$el.find('.qrcode').get(0), {
            text: `otpauth://totp/${this.label}?secret=${this.secret}`,
            width: 256,
            height: 256,
            colorDark : '#000000',
            colorLight : '#ffffff',
            correctLevel : QRCode.CorrectLevel.H,
        });
		logger.debug('<<< Exiting afterRender()');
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
