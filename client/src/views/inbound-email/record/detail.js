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

import DetailRecordView from 'views/record/detail';
const logger = console;

export default class extends DetailRecordView {

    hasModifyDetailLayout = true

    setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        this.setupFieldsBehaviour();
        this.initSslFieldListening();
		logger.debug('<<< Exiting setup()');
    }

    modifyDetailLayout(layout) {
		logger.debug(`>>> Entering modifyDetailLayout(layout=${layout})`);
        layout.filter(panel => panel.tabLabel === '$label:SMTP')
            .forEach(panel => {
                panel.rows.forEach(row => {
                    row.forEach(item => {
                        const labelText = this.translate(item.name, 'fields', 'InboundEmail');

                        if (labelText && labelText.indexOf('SMTP ') === 0) {
                            item.labelText = Espo.Utils.upperCaseFirst(labelText.substring(5));
							logger.debug(`<<< Exiting modifyDetailLayout(layout=${layout})`);
                        }
                    });
                })
            });
    }

    wasFetched() {
		logger.debug('>>> Entering wasFetched()');
        if (!this.model.isNew()) {
		logger.debug('<<< Exiting wasFetched()');
            return !!((this.model.get('fetchData') || {}).lastUID);
        }

        return false;
    }

    initSmtpFieldsControl() {
		logger.debug('>>> Entering initSmtpFieldsControl()');
        this.controlSmtpFields();
        this.listenTo(this.model, 'change:useSmtp', this.controlSmtpFields, this);
        this.listenTo(this.model, 'change:smtpAuth', this.controlSmtpFields, this);
		logger.debug('<<< Exiting initSmtpFieldsControl()');
    }

    controlSmtpFields() {
		logger.debug('>>> Entering controlSmtpFields()');
        if (this.model.get('useSmtp')) {
            this.showField('smtpHost');
            this.showField('smtpPort');
            this.showField('smtpAuth');
            this.showField('smtpSecurity');
            this.showField('smtpTestSend');
            this.showField('fromName');
            this.showField('smtpIsShared');
            this.showField('smtpIsForMassEmail');

            this.setFieldRequired('smtpHost');
            this.setFieldRequired('smtpPort');

            this.controlSmtpAuthField();

            return;
        }

        this.hideField('smtpHost');
        this.hideField('smtpPort');
        this.hideField('smtpAuth');
        this.hideField('smtpUsername');
        this.hideField('smtpPassword');
        this.hideField('smtpAuthMechanism');
        this.hideField('smtpSecurity');
        this.hideField('smtpTestSend');
        this.hideField('fromName');
        this.hideField('smtpIsShared');
        this.hideField('smtpIsForMassEmail');

        this.setFieldNotRequired('smtpHost');
        this.setFieldNotRequired('smtpPort');
        this.setFieldNotRequired('smtpUsername');
		logger.debug('<<< Exiting controlSmtpFields()');
    }

    controlSmtpAuthField() {
		logger.debug('>>> Entering controlSmtpAuthField()');
        if (this.model.get('smtpAuth')) {
            this.showField('smtpUsername');
            this.showField('smtpPassword');
            this.showField('smtpAuthMechanism');
            this.setFieldRequired('smtpUsername');

            return;
        }

        this.hideField('smtpUsername');
        this.hideField('smtpPassword');
        this.hideField('smtpAuthMechanism');
        this.setFieldNotRequired('smtpUsername');
		logger.debug('<<< Exiting controlSmtpAuthField()');
    }

    controlStatusField() {
		logger.debug('>>> Entering controlStatusField()');
        const list = ['username', 'port', 'host', 'monitoredFolders'];

		logger.debug(`controlStatusField(): list → ${list}`);
        if (this.model.get('status') === 'Active' && this.model.get('useImap')) {
            list.forEach(item => {
                this.setFieldRequired(item);
            });

            return;
        }

        list.forEach(item => {
            this.setFieldNotRequired(item);
        });
		logger.debug('<<< Exiting controlStatusField()');
    }

    setupFieldsBehaviour() {
		logger.debug('>>> Entering setupFieldsBehaviour()');
        this.controlStatusField();

        this.listenTo(this.model, 'change:status', (model, value, o) => {
            if (o.ui) {
                this.controlStatusField();
            }
        });

        this.listenTo(this.model, 'change:useImap', (model, value, o) => {
            if (o.ui) {
                this.controlStatusField();
            }
        });

        if (this.wasFetched()) {
            this.setFieldReadOnly('fetchSince');
        } else {
            this.setFieldNotReadOnly('fetchSince');
        }

        this.initSmtpFieldsControl();

        const handleRequirement = (model) => {
			logger.debug(`>>> Entering handleRequirement(model=${model})`);
            if (model.get('createCase')) {
                this.showField('caseDistribution');
            } else {
                this.hideField('caseDistribution');
            }

            if (
                model.get('createCase') &&
                ['Round-Robin', 'Least-Busy'].indexOf(model.get('caseDistribution')) !== -1
            ) {
                this.setFieldRequired('team');
                this.showField('targetUserPosition');
            } else {
                this.setFieldNotRequired('team');
                this.hideField('targetUserPosition');
            }

            if (model.get('createCase') && 'Direct-Assignment' === model.get('caseDistribution')) {
                this.setFieldRequired('assignToUser');
                this.showField('assignToUser');
            } else {
                this.setFieldNotRequired('assignToUser');
                this.hideField('assignToUser');
            }

            if (model.get('createCase') && model.get('createCase') !== '') {
                this.showField('team');
            } else {
                this.hideField('team');
				logger.debug(`<<< Exiting handleRequirement(model=${model})`);
            }
        };

        this.listenTo(this.model, 'change:createCase', (model, value, o) => {
            handleRequirement(model);

            if (!o.ui) {
                return;
            }

            if (!model.get('createCase')) {
                this.model.set({
                    caseDistribution: '',
                    teamId: null,
                    teamName: null,
                    assignToUserId: null,
                    assignToUserName: null,
                    targetUserPosition: '',
                });
            }
        });

        handleRequirement(this.model);

        this.listenTo(this.model, 'change:caseDistribution', (model, value, o) => {
            handleRequirement(model);

            if (!o.ui) {
                return;
            }

            setTimeout(() => {
                if (!this.model.get('caseDistribution')) {
                    this.model.set({
                        assignToUserId: null,
                        assignToUserName: null,
                        targetUserPosition: ''
                    });

                    return;
                }

                if (this.model.get('caseDistribution') === 'Direct-Assignment') {
                    this.model.set({
                        targetUserPosition: '',
                    });
                }

                this.model.set({
                    assignToUserId: null,
                    assignToUserName: null,
                });
            }, 10);
        });
		logger.debug('<<< Exiting setupFieldsBehaviour()');
    }

    initSslFieldListening() {
		logger.debug('>>> Entering initSslFieldListening()');
        this.listenTo(this.model, 'change:security', (model, value, o) => {
            if (!o.ui) {
                return;
            }

            if (value === 'SSL') {
                this.model.set('port', 993);
            } else {
                this.model.set('port', 143);
            }
        });

        this.listenTo(this.model, 'change:smtpSecurity', (model, value, o) => {
            if (!o.ui) {
                return;
            }

            if (value === 'SSL') {
                this.model.set('smtpPort', 465);
            } else if (value === 'TLS') {
                this.model.set('smtpPort', 587);
            } else {
                this.model.set('smtpPort', 25);
				logger.debug('<<< Exiting initSslFieldListening()');
            }
        });
    }
}
