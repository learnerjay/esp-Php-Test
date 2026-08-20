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
import Ajax from 'ajax';
import Ui from 'ui';
const logger = console;

class NotificationListView extends View {

    template = 'notification/list'

    /**
     * @private
     * @type {boolean}
     */
    groupingEnabled

    setup() {
		logger.debug('>>> Entering setup()');
        this.addActionHandler('refresh', () => this.actionRefresh());

        this.addActionHandler('markAllNotificationsRead', () => this.actionMarkAllRead());

        this.groupingEnabled = this.getPreferences().get('notificationGrouping') === true;

        const promise =
            this.getCollectionFactory().create('Notification')
                .then(collection => {
                    this.collection = collection;
                    this.collection.maxSize = this.getConfig().get('recordsPerPage') || 20;
                })

		logger.debug(`setup(): this.collection → ${this.collection}`);
        this.wait(promise);
		logger.debug('<<< Exiting setup()');
    }

    actionRefresh() {
		logger.debug('>>> Entering actionRefresh()');
        Ui.notifyWait();

        const $btn = this.$el.find('[data-action="refresh"]');
        $btn.addClass('disabled').attr('disabled', 'disabled');

        this.animateRefreshButton();

        this.getRecordView().showNewRecords()
            .then(() => {
                Ui.notify(false);
            })
            .finally(() => $btn.removeClass('disabled').removeAttr('disabled'));
			logger.debug('<<< Exiting actionRefresh()');
    }

    animateRefreshButton() {
		logger.debug('>>> Entering animateRefreshButton()');
        const iconEl = this.element.querySelector('button[data-action="refresh"] span');

		logger.debug(`animateRefreshButton(): iconEl → ${iconEl}`);
        if (iconEl) {
            iconEl.classList.add('animation-spin-fast');

            setTimeout(() => iconEl.classList.remove('animation-spin-fast'), 500);
			logger.debug('<<< Exiting animateRefreshButton()');
        }
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        const viewName = this.getMetadata().get(['clientDefs', 'Notification', 'recordViews', 'list']) ||
            'views/notification/record/list';

		logger.debug(`afterRender(): viewName → ${viewName}`);
        const options = {
            selector: '.notification-list',
            collection: this.collection,
            showCount: false,
            rowActionsView: 'views/record/row-actions/remove-only',
            listLayout: {
                rows: [
                    [
                        {
                            name: 'data',
                            view: 'views/notification/fields/container',
                            options: {
                                containerSelector: this.getSelector(),
                                groupingEnabled: this.groupingEnabled,
                            },
                        },
                    ],
                ],
            },
        };

        this.collection
            .fetch()
            .then(() => this.createView('list', viewName, options))
            .then(view => view.render())
            .then(view => {
                view.$el.find('> .list > .list-group');
            });
			logger.debug('<<< Exiting afterRender()');
    }

    actionMarkAllRead() {
		logger.debug('>>> Entering actionMarkAllRead()');
        this.collection.trigger('all-read');

        Ui.notifyWait();

        const $link = this.$el.find('[data-action="markAllNotificationsRead"]');
        $link.attr('disabled', 'disabled').addClass('disabled');

        Ajax.postRequest('Notification/action/markAllRead')
            .then(() => {
                this.trigger('all-read');
                Ui.notify(false);

                this.$el.find('.badge-circle-warning').remove();
            })
            .finally(() => $link.removeAttr('disabled').removeClass('disabled'));

        this.collection.models.forEach(model => {
            model.set('read', true, {sync: true});
        });
		logger.debug('<<< Exiting actionMarkAllRead()');
    }

    /**
     * @return {module:views/notification/record/list}
     */
    getRecordView() {
		logger.debug('>>> Entering getRecordView()');
		logger.debug('<<< Exiting getRecordView()');
        return this.getView('list');
    }
}

export default NotificationListView;
