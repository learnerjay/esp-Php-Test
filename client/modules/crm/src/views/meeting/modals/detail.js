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

import moment from 'moment';
import DetailModalView from 'views/modals/detail';
const logger = console;

class MeetingModalDetailView extends DetailModalView {

    duplicateAction = true

    setup() {
		logger.info('>>> Entering setup()');
        super.setup();

        this.setupStatuses();
		logger.info('<<< Exiting setup()');
    }

    setupStatuses() {
		logger.info('>>> Entering setupStatuses()');
        if (this.notActualStatusList) {
            return;
        }

        this.notActualStatusList = [
            ...(this.getMetadata().get(`scopes.${this.entityType}.completedStatusList`) || []),
            ...(this.getMetadata().get(`scopes.${this.entityType}.canceledStatusList`) || []),
        ];
		logger.debug(`setupStatuses(): this.notActualStatusList → ${this.notActualStatusList}`);
		logger.info('<<< Exiting setupStatuses()');
    }

    setupAfterModelCreated() {
		logger.info('>>> Entering setupAfterModelCreated()');
        super.setupAfterModelCreated();

        const buttonData = this.getAcceptanceButtonData();

        this.addButton({
            name: 'setAcceptanceStatus',
            html: buttonData.html,
            hidden: this.hasAcceptanceStatusButton(),
            style: buttonData.style,
            className: 'btn-text',
            pullLeft: true,
            onClick: () => this.actionSetAcceptanceStatus(),
        }, 'cancel');

        if (
            !this.getAcl().getScopeForbiddenFieldList(this.model.entityType).includes('status')
        ) {
            this.addDropdownItem({
                name: 'setHeld',
                text: this.translate('Set Held', 'labels', this.model.entityType),
                hidden: true,
                iconClass: 'fas fa-check',
            });

            this.addDropdownItem({
                name: 'setNotHeld',
                text: this.translate('Set Not Held', 'labels', this.model.entityType),
                hidden: true,
            });
        }

        this.addDropdownItem({
            name: 'sendInvitations',
            text: this.translate('Send Invitations', 'labels', 'Meeting'),
            hidden: !this.isSendInvitationsToBeDisplayed(),
            onClick: () => this.actionSendInvitations(),
            groupIndex: 10,
            iconClass: 'far fa-paper-plane',
        });

		logger.debug(`setupAfterModelCreated(): buttonData → ${buttonData}`);
        this.initAcceptanceStatus();

        this.on('switch-model', (model, previousModel) => {
            this.stopListening(previousModel, 'sync');
            this.initAcceptanceStatus();
        });

        this.on('after:save', () => {
            if (this.hasAcceptanceStatusButton()) {
                this.showAcceptanceButton();
            } else {
                this.hideAcceptanceButton();
            }

            if (this.isSendInvitationsToBeDisplayed()) {
                this.showActionItem('sendInvitations');
            } else {
                this.hideActionItem('sendInvitations');
            }
        });

        this.listenTo(this.model, 'sync', () => {
            if (this.isSendInvitationsToBeDisplayed()) {
                this.showActionItem('sendInvitations');

                return;
            }

            this.hideActionItem('sendInvitations');
        });

        this.listenTo(this.model, 'after:save', () => {
            if (this.isSendInvitationsToBeDisplayed()) {
                this.showActionItem('sendInvitations');

                return;
            }

            this.hideActionItem('sendInvitations');
        });
		logger.info('<<< Exiting setupAfterModelCreated()');
    }

    controlRecordButtonsVisibility() {
		logger.info('>>> Entering controlRecordButtonsVisibility()');
        super.controlRecordButtonsVisibility();

        this.controlStatusActionVisibility();
		logger.info('<<< Exiting controlRecordButtonsVisibility()');
    }

    controlStatusActionVisibility() {
		logger.info('>>> Entering controlStatusActionVisibility()');
        this.setupStatuses();

        if (
            this.getAcl().check(this.model, 'edit') &&
            !this.notActualStatusList.includes(this.model.get('status'))
        ) {
            this.showActionItem('setHeld');
            this.showActionItem('setNotHeld');

            return;
        }

        this.hideActionItem('setHeld');
        this.hideActionItem('setNotHeld');
		logger.info('<<< Exiting controlStatusActionVisibility()');
    }

    initAcceptanceStatus() {
		logger.info('>>> Entering initAcceptanceStatus()');
        if (this.hasAcceptanceStatusButton()) {
            this.showAcceptanceButton();
        } else {
            this.hideAcceptanceButton();
        }

        this.listenTo(this.model, 'sync', () => {
            if (this.hasAcceptanceStatusButton()) {
                this.showAcceptanceButton();
            } else {
                this.hideAcceptanceButton();
				logger.info('<<< Exiting initAcceptanceStatus()');
            }
        });
    }

    /**
     *
     * @return {{
     *     style: 'default'|'danger'|'success'|'warning'|'info',
     *     html: string,
     *     text: string,
     * }}
     */
    getAcceptanceButtonData() {
		logger.info('>>> Entering getAcceptanceButtonData()');
        const acceptanceStatus = this.model.getLinkMultipleColumn('users', 'status', this.getUser().id);

		logger.debug(`getAcceptanceButtonData(): acceptanceStatus → ${acceptanceStatus}`);
        let text;
        let style = 'default';
		logger.debug(`getAcceptanceButtonData(): style → ${style}`);

        let iconHtml = null;

        if (acceptanceStatus && acceptanceStatus !== 'None') {
            text = this.getLanguage().translateOption(acceptanceStatus, 'acceptanceStatus', this.model.entityType);

            style = this.getMetadata()
                .get(['entityDefs', this.model.entityType,
                    'fields', 'acceptanceStatus', 'style', acceptanceStatus]);

            if (style) {
                const iconClass = ({
                    'success': 'fas fa-check-circle',
                    'danger': 'fas fa-times-circle',
                    'warning': 'fas fa-question-circle',
                })[style];

                iconHtml = $('<span>')
                    .addClass(iconClass)
                    .addClass('text-' + style)
                    .get(0).outerHTML;
            }
        } else {
            text = typeof acceptanceStatus !== 'undefined' ?
                this.translate('Acceptance', 'labels', 'Meeting') :
                ' ';
				logger.debug(`getAcceptanceButtonData(): text → ${text}`);
        }

        let html = this.getHelper().escapeString(text);
		logger.debug(`getAcceptanceButtonData(): html → ${html}`);

        if (iconHtml) {
            html = iconHtml + ' ' + html;
        }

		logger.info('<<< Exiting getAcceptanceButtonData()');
        return {
            style: style,
            text: text,
            html: html,
        };
    }

    showAcceptanceButton() {
		logger.info('>>> Entering showAcceptanceButton()');
        this.showActionItem('setAcceptanceStatus');
        this.updateActionItem('setAcceptanceStatus', this.getAcceptanceButtonData());
		logger.info('<<< Exiting showAcceptanceButton()');
    }

    hideAcceptanceButton() {
		logger.info('>>> Entering hideAcceptanceButton()');
        this.hideActionItem('setAcceptanceStatus');
		logger.info('<<< Exiting hideAcceptanceButton()');
    }

    hasAcceptanceStatusButton() {
		logger.info('>>> Entering hasAcceptanceStatusButton()');
        if (!this.model.has('status')) {
            return false;
        }

        if (!this.model.has('usersIds')) {
            return false;
        }

        if (this.notActualStatusList.includes(this.model.get('status'))) {
            return false;
        }

        if (!~this.model.getLinkMultipleIdList('users').indexOf(this.getUser().id)) {
            return false;
        }
		logger.info('<<< Exiting hasAcceptanceStatusButton()');
        return true;
    }

    actionSetAcceptanceStatus() {
		logger.info('>>> Entering actionSetAcceptanceStatus()');
        this.createView('dialog', 'crm:views/meeting/modals/acceptance-status', {
            model: this.model,
        }, (view) => {
            view.render();

            this.listenTo(view, 'set-status', (status) => {
                this.hideAcceptanceButton();

                Espo.Ui.notifyWait();

                Espo.Ajax
                    .postRequest(this.model.entityType + '/action/setAcceptanceStatus', {
                        id: this.model.id,
                        status: status,
                    })
                    .then(() => {
                        this.model.fetch()
                            .then(() => {
                                Espo.Ui.notify(false);
								const _start_actionSetAcceptanceStatus_257 = Date.now();
								logger.debug(`actionSetAcceptanceStatus(): API call took ${Date.now() - _start_actionSetAcceptanceStatus_257} ms`);

                                setTimeout(() => {
                                    this.$el.find(`button[data-name="setAcceptanceStatus"]`).focus();
                                }, 50)
                            });
                    });
            });
        });
    }

    actionSetHeld() {
		logger.info('>>> Entering actionSetHeld()');
        this.model.save({status: 'Held'});

        // Needed for calendar update.
        this.trigger('after:save', this.model);
		logger.info('<<< Exiting actionSetHeld()');
    }

    actionSetNotHeld() {
		logger.info('>>> Entering actionSetNotHeld()');
        this.model.save({status: 'Not Held'});

        // Needed for calendar update.
        this.trigger('after:save', this.model);
		logger.info('<<< Exiting actionSetNotHeld()');
    }

    isSendInvitationsToBeDisplayed() {
		logger.info('>>> Entering isSendInvitationsToBeDisplayed()');
        if (this.notActualStatusList.includes(this.model.get('status'))) {
            return false;
        }

        const dateEnd = this.model.get('dateEnd');

        if (
            dateEnd &&
            this.getDateTime().toMoment(dateEnd).isBefore(moment.now())
        ) {
			logger.debug(`isSendInvitationsToBeDisplayed(): dateEnd → ${dateEnd}`);
            return false;
        }

        if (!this.getAcl().checkModel(this.model, 'edit')) {
            return false;
        }

        const userIdList = this.model.getLinkMultipleIdList('users');
		logger.debug(`isSendInvitationsToBeDisplayed(): userIdList → ${userIdList}`);
        const contactIdList = this.model.getLinkMultipleIdList('contacts');
		logger.debug(`isSendInvitationsToBeDisplayed(): contactIdList → ${contactIdList}`);
        const leadIdList = this.model.getLinkMultipleIdList('leads');
		logger.debug(`isSendInvitationsToBeDisplayed(): leadIdList → ${leadIdList}`);

        if (!contactIdList.length && !leadIdList.length && !userIdList.length) {
            return false;
        }

		logger.info('<<< Exiting isSendInvitationsToBeDisplayed()');
        return true;
    }

    actionSendInvitations() {
		logger.info('>>> Entering actionSendInvitations()');
        Espo.Ui.notifyWait();

        this.createView('dialog', 'crm:views/meeting/modals/send-invitations', {
            model: this.model,
        }).then(view => {
            Espo.Ui.notify(false);

            view.render();

            this.listenToOnce(view, 'sent', () => this.model.fetch());
        });
		logger.info('<<< Exiting actionSendInvitations()');
    }
}

export default MeetingModalDetailView;
