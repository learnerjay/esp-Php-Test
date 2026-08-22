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

import DetailView from 'views/detail';
import moment from 'moment';
const logger = console;

class MeetingDetailView extends DetailView {

    cancellationPeriod = '8 hours'

    setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        this.setupStatuses();

        this.addMenuItem('buttons', {
            name: 'sendInvitations',
            text: this.translate('Send Invitations', 'labels', 'Meeting'),
            acl: 'edit',
            hidden: true,
            onClick: () => this.actionSendInvitations(),
        });

        this.addMenuItem('dropdown', {
            name: 'sendCancellation',
            text: this.translate('Send Cancellation', 'labels', 'Meeting'),
            acl: 'edit',
            hidden: true,
            onClick: () => this.actionSendCancellation(),
        });

        this.addMenuItem('buttons', {
            name: 'setAcceptanceStatus',
            text: '',
            style: 'text',
            hidden: true,
            onClick: () => this.actionSetAcceptanceStatus(),
        });

        this.setupCancellationPeriod();

        this.controlSendInvitationsButton();
        this.controlAcceptanceStatusButton();
        this.controlSendCancellationButton();

        this.listenTo(this.model, 'sync', () => {
            this.controlSendInvitationsButton();
            this.controlSendCancellationButton();
        });

        this.listenTo(this.model, 'sync', () => this.controlAcceptanceStatusButton());
		logger.debug('<<< Exiting setup()');
    }

    setupStatuses() {
		logger.debug('>>> Entering setupStatuses()');
        this.canceledStatusList = this.getMetadata().get(`scopes.${this.entityType}.canceledStatusList`) || [];

        this.notActualStatusList = [
            ...(this.getMetadata().get(`scopes.${this.entityType}.completedStatusList`) || []),
            ...this.canceledStatusList,
        ];
			logger.debug('<<< Exiting setupStatuses()');
    }

    setupCancellationPeriod() {
		logger.debug('>>> Entering setupCancellationPeriod()');
        this.cancellationPeriodAmount = 0;
        this.cancellationPeriodUnits = 'hours';

        const cancellationPeriod = this.getConfig().get('eventCancellationPeriod') || this.cancellationPeriod;
		logger.debug(`setupCancellationPeriod(): cancellationPeriod → ${cancellationPeriod}`);

        if (!cancellationPeriod) {
			logger.debug(`setupCancellationPeriod(): this.cancellationPeriodAmount → ${this.cancellationPeriodAmount}`);
		logger.debug(`setupCancellationPeriod(): this.cancellationPeriodUnits → ${this.cancellationPeriodUnits}`);
            return;
        }

        const arr = cancellationPeriod.split(' ');
		logger.debug(`setupCancellationPeriod(): arr → ${arr}`);

        this.cancellationPeriodAmount = parseInt(arr[0]);
        this.cancellationPeriodUnits = arr[1] ?? 'hours';
    }

    controlAcceptanceStatusButton() {
		logger.debug('>>> Entering controlAcceptanceStatusButton()');
        if (!this.model.has('status')) {
            return;
        }

        if (!this.model.has('usersIds')) {
            return;
        }

        if (this.notActualStatusList.includes(this.model.get('status'))) {
            this.hideHeaderActionItem('setAcceptanceStatus');

            return;
        }

        if (!this.model.getLinkMultipleIdList('users').includes(this.getUser().id)) {
            this.hideHeaderActionItem('setAcceptanceStatus');

            return;
        }

        const acceptanceStatus = this.model.getLinkMultipleColumn('users', 'status', this.getUser().id);
		logger.debug(`controlAcceptanceStatusButton(): acceptanceStatus → ${acceptanceStatus}`);

        let text;
        let style = 'default';
		logger.debug(`controlAcceptanceStatusButton(): style → ${style}`);

        if (acceptanceStatus && acceptanceStatus !== 'None') {
            text = this.getLanguage().translateOption(acceptanceStatus, 'acceptanceStatus', this.model.entityType);

            style = this.getMetadata()
                .get(['entityDefs', this.model.entityType, 'fields',
                    'acceptanceStatus', 'style', acceptanceStatus]);
        }
        else {
            text = this.translate('Acceptance', 'labels', 'Meeting');
        }

		logger.debug(`controlAcceptanceStatusButton(): text → ${text}`);
        let iconHtml = '';

		logger.debug(`controlAcceptanceStatusButton(): iconHtml → ${iconHtml}`);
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

        this.updateMenuItem('setAcceptanceStatus', {
            text: text,
            iconHtml: iconHtml,
            hidden: false,
        });
		logger.debug('<<< Exiting controlAcceptanceStatusButton()');
    }

    controlSendInvitationsButton() {
		logger.debug('>>> Entering controlSendInvitationsButton()');
        let show = true;

        if (this.notActualStatusList.includes(this.model.get('status'))) {
            show = false;
        }

        if (
            show &&
            !this.getAcl().checkModel(this.model, 'edit')
        ) {
            show = false;
        }

        if (show) {
            const userIdList = this.model.getLinkMultipleIdList('users');
			logger.debug(`controlSendInvitationsButton(): userIdList → ${userIdList}`);
            const contactIdList = this.model.getLinkMultipleIdList('contacts');
			logger.debug(`controlSendInvitationsButton(): contactIdList → ${contactIdList}`);
            const leadIdList = this.model.getLinkMultipleIdList('leads');
			logger.debug(`controlSendInvitationsButton(): leadIdList → ${leadIdList}`);

            if (!contactIdList.length && !leadIdList.length && !userIdList.length) {
                show = false;
            }
            /*else if (
                !contactIdList.length &&
                !leadIdList.length &&
                userIdList.length === 1 &&
                userIdList[0] === this.getUser().id &&
                this.model.getLinkMultipleColumn('users', 'status', this.getUser().id) === 'Accepted'
            ) {
                show = false;
            }*/
        }

        if (show) {
            const dateEnd = this.model.get('dateEnd');

            if (
                dateEnd &&
                this.getDateTime().toMoment(dateEnd).isBefore(moment.now())
            ) {
				logger.debug(`controlSendInvitationsButton(): dateEnd → ${dateEnd}`);
                show = false;
            }
        }

        show ?
            this.showHeaderActionItem('sendInvitations') :
            this.hideHeaderActionItem('sendInvitations');
			logger.debug('<<< Exiting controlSendInvitationsButton()');
    }

    controlSendCancellationButton() {
		logger.debug('>>> Entering controlSendCancellationButton()');
        let show = this.canceledStatusList.includes(this.model.get('status'));

        if (show) {
            const dateEnd = this.model.get('dateEnd');

            if (
                dateEnd &&
                this.getDateTime()
                    .toMoment(dateEnd)
                    .add(this.cancellationPeriodAmount, this.cancellationPeriodUnits)
                    .isBefore(moment.now())
            ) {
				logger.debug(`controlSendCancellationButton(): dateEnd → ${dateEnd}`);
                show = false;
            }
        }

        if (show) {
            const userIdList = this.model.getLinkMultipleIdList('users');
			logger.debug(`controlSendCancellationButton(): userIdList → ${userIdList}`);
            const contactIdList = this.model.getLinkMultipleIdList('contacts');
			logger.debug(`controlSendCancellationButton(): contactIdList → ${contactIdList}`);
            const leadIdList = this.model.getLinkMultipleIdList('leads');
			logger.debug(`controlSendCancellationButton(): leadIdList → ${leadIdList}`);

            if (!contactIdList.length && !leadIdList.length && !userIdList.length) {
                show = false;
            }
        }

        show ?
            this.showHeaderActionItem('sendCancellation') :
            this.hideHeaderActionItem('sendCancellation');
			logger.debug('<<< Exiting controlSendCancellationButton()');
    }

    actionSendInvitations() {
		logger.debug('>>> Entering actionSendInvitations()');
        Espo.Ui.notifyWait();

        this.createView('dialog', 'crm:views/meeting/modals/send-invitations', {
            model: this.model,
        }).then(view => {
            Espo.Ui.notify(false);
            view.render();

            this.listenToOnce(view, 'sent', () => this.model.fetch());
        });
		const _start_actionSendInvitations = Date.now();
    }

    actionSendCancellation() {
		logger.debug('>>> Entering actionSendCancellation()');
        Espo.Ui.notifyWait();

        this.createView('dialog', 'crm:views/meeting/modals/send-cancellation', {
            model: this.model,
        }).then(view => {
            Espo.Ui.notify(false);
            view.render();

            this.listenToOnce(view, 'sent', () => this.model.fetch());
        });
		const _start_actionSendCancellation = Date.now();
    }

    // noinspection JSUnusedGlobalSymbols
    actionSetAcceptanceStatus() {
	logger.debug('>>> Entering actionSetAcceptanceStatus()');

        this.createView('dialog', 'crm:views/meeting/modals/acceptance-status', {
            model: this.model
        }, (view) => {
            view.render();


            this.listenTo(view, 'set-status', (status) => {
                this.disableMenuItem('setAcceptanceStatus');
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
								const _start_actionSetAcceptanceStatus = Date.now();
                                this.enableMenuItem('setAcceptanceStatus');
                            });
                    })
                    .catch(() => this.enableMenuItem('setAcceptanceStatus'));
            });
        });
    }
}

export default MeetingDetailView;
