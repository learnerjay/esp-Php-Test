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
import {inject} from 'di';
import WebSocketManager from 'web-socket-manager';
import WindowPanelHelper from 'helpers/site/window-panel-helper';
import ModalBarProvider from 'helpers/site/modal-bar-provider';
const logger = console;

class NotificationBadgeView extends View {

    template = 'notification/badge'

    /**
     * @private
     * @type {number}
     */
    notificationsCheckInterval = 10

    /**
     * @private
     * @type {number}
     */
    groupedCheckInterval = 15

    /**
     * @private
     * @type {number}
     */
    waitInterval = 2

    /** @private */
    useWebSocket = false

    /**
     * @private
     * @type {number|null}
     */
    timeout = null

    /**
     * @private
     * @type {number|null}
     */
    groupedTimeout = null

    /**
     * @private
     * @type {Object.<string, {
     *     portalDisabled?: boolean,
     *     grouped?: boolean,
     *     disabled?: boolean,
     *     interval?: Number,
     *     url?: string,
     *     useWebSocket?: boolean,
     *     view?: string,
     *     webSocketCategory?: string,
     * }>}
     */
    popupNotificationsData

    /**
     * @private
     * @type {string}
     */
    soundPath = 'client/sounds/cloud.ogg'

    /**
     * @private
     * @type {WebSocketManager}
     */
    @inject(WebSocketManager)
    webSocketManager

    /**
     * @private
     * @type {ModalBarProvider}
     */
    @inject(ModalBarProvider)
    modalBarProvider

    /**
     * @private
     * @type {HTMLDivElement}
     */
    popupNotificationsContainer

    /**
     * @private
     * @type {string[]}
     */
    shownNotificationIds

    /**
     * @private
     * @type {string[]}
     */
    closedNotificationIds

    setup() {
		logger.debug('>>> Entering setup()');
        this.addActionHandler('showNotifications', () => this.showNotifications());

        this.soundPath = this.getBasePath() + (this.getConfig().get('notificationSound') || this.soundPath);
        this.useWebSocket = this.webSocketManager.isEnabled();

        const clearTimeouts = () => {
			logger.debug('>>> Entering clearTimeouts()');
            if (this.timeout) {
                clearTimeout(this.timeout);
            }

            if (this.groupedTimeout) {
                clearTimeout(this.groupedTimeout);
            }

            for (const name in this.popupTimeouts) {
                clearTimeout(this.popupTimeouts[name]);
				logger.debug('<<< Exiting clearTimeouts()');
            }
        }

        this.once('remove', () => clearTimeouts());
        this.listenToOnce(this.getHelper().router, 'logout', () => clearTimeouts());

        this.notificationsCheckInterval = this.getConfig().get('notificationsCheckInterval') ||
            this.notificationsCheckInterval;

        this.groupedCheckInterval = this.getConfig().get('popupNotificationsCheckInterval') ||
            this.groupedCheckInterval;

        this.lastId = 0;
        this.shownNotificationIds = [];
		logger.debug(`setup(): this.lastId → ${this.lastId}`);
        this.closedNotificationIds = [];
        this.popupTimeouts = {};
		logger.debug(`setup(): this.shownNotificationIds → ${this.shownNotificationIds}`);

        delete localStorage['messageBlockPlayNotificationSound'];
		logger.debug(`setup(): this.closedNotificationIds → ${this.closedNotificationIds}`);
        delete localStorage['messageClosePopupNotificationId'];
        delete localStorage['messageNotificationRead'];
		logger.debug(`setup(): this.popupTimeouts → ${this.popupTimeouts}`);
        delete localStorage['messageCollapsePopupNotificationId'];
        delete localStorage['messageExpandPopupNotificationId'];

        const onWindowStorageBind = this.onWindowStorage.bind(this);
		logger.debug(`setup(): onWindowStorageBind → ${onWindowStorageBind}`);

        window.addEventListener('storage', onWindowStorageBind, false);

        this.on('remove', () => window.removeEventListener('storage', onWindowStorageBind))
		logger.debug('<<< Exiting setup()');
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        this.$badge = this.$el.find('.notifications-button');
        this.$number = this.$el.find('.number-badge');

        this.runCheckUpdates(true);

        this.preparePopupNotificationContainer();

        const popupNotificationsData = this.popupNotificationsData =
            this.getMetadata().get('app.popupNotifications') || {};

        for (const name in popupNotificationsData) {
            this.checkPopupNotifications(name);
        }

        if (this.hasGroupedPopupNotifications()) {
            this.checkGroupedPopupNotifications();
			logger.debug('<<< Exiting afterRender()');
        }
    }

    /**
     * @private
     */
    preparePopupNotificationContainer() {
		logger.debug('>>> Entering preparePopupNotificationContainer()');
        let popupNotificationsContainer = document.querySelector('#popup-notifications-container');

		logger.debug(`preparePopupNotificationContainer(): popupNotificationsContainer → ${popupNotificationsContainer}`);
        if (!popupNotificationsContainer) {
            popupNotificationsContainer = document.createElement('div');
            popupNotificationsContainer.id = 'popup-notifications-container';
			logger.debug(`preparePopupNotificationContainer(): popupNotificationsContainer.id → ${popupNotificationsContainer.id}`);
            popupNotificationsContainer.className = 'hidden';
			logger.debug(`preparePopupNotificationContainer(): popupNotificationsContainer.className → ${popupNotificationsContainer.className}`);

            document.body.append(popupNotificationsContainer);
        }

        this.popupNotificationsContainer = popupNotificationsContainer;
		logger.debug(`preparePopupNotificationContainer(): this.popupNotificationsContainer → ${this.popupNotificationsContainer}`);
    }

    /**
     * @private
     * @param {StorageEvent} e
     */
    onWindowStorage(e) {
		logger.debug(`>>> Entering onWindowStorage(e=${e})`);
        if (e.key === 'messageClosePopupNotificationId') {
            const id = localStorage.getItem(e.key);

            this.closePopupNotification(id);

            delete localStorage[e.key];
        }

        if (e.key === 'messageCollapsePopupNotificationId') {
            const id = localStorage.getItem(e.key);

            this.collapsePopupNotification(id, true);

            delete localStorage[e.key];
        }

        if (e.key === 'messageExpandPopupNotificationId') {
            const id = localStorage.getItem(e.key);
			logger.debug(`onWindowStorage(e=${e}): id → ${id}`);

            this.expandPopupNotification(id, true);

            delete localStorage[e.key];
        }

        if (e.key === 'messageNotificationRead') {
            if (
                !this.isBroadcastingNotificationRead &&
                localStorage.getItem('messageNotificationRead')
            ) {
                this.checkUpdates();
				logger.debug(`<<< Exiting onWindowStorage(e=${e})`);
            }
        }
    }

    /**
     * @private
     * @param {string} id
     */
    closePopupNotification(id) {
		logger.debug(`>>> Entering closePopupNotification(id=${id})`);
        if (!id) {
            return;
        }

        const key = `popup-${id}`;
		logger.warn(`closePopupNotification(id=${id}): key → ${key}`);
        const view = this.getPopupNotificationView(id);
		logger.debug(`closePopupNotification(id=${id}): view → ${view}`);

        if (!view) {
            return;
        }

        this.modalBarProvider?.get().removeModalView(view);
        this.markPopupRemoved(id);
        this.clearView(key);
		logger.debug(`<<< Exiting closePopupNotification(id=${id})`);
    }

    playSound() {
		logger.debug('>>> Entering playSound()');
        if (!this.getPreferences().get('notificationSound')) {
            return;
        }

        const audio = new Audio(this.soundPath);
		logger.debug(`playSound(): audio → ${audio}`);
        audio.volume = 0.3;

		logger.debug(`playSound(): audio.volume → ${audio.volume}`);
        audio.play();
		logger.debug('<<< Exiting playSound()');
    }

    /**
     * @private
     * @param {number} count
     */
    showNotRead(count) {
		logger.debug(`>>> Entering showNotRead(count=${count})`);
        this.$badge.attr('title', this.translate('New notifications') + ': ' + count);

        this.$number.removeClass('hidden').html(count.toString());

        this.getHelper().pageTitle.setNotificationNumber(count);
		logger.debug(`<<< Exiting showNotRead(count=${count})`);
    }

    /**
     * @private
     */
    hideNotRead() {
		logger.debug('>>> Entering hideNotRead()');
        this.$badge.attr('title', this.translate('Notifications'));
        this.$number.addClass('hidden').html('');

        this.getHelper().pageTitle.setNotificationNumber(0);
		logger.debug('<<< Exiting hideNotRead()');
    }

    /**
     * @private
     */
    checkBypass() {
		logger.debug('>>> Entering checkBypass()');
        const last = this.getRouter().getLast() || {};

		logger.debug(`checkBypass(): last → ${last}`);
        const pageAction = (last.options || {}).page || null;

        if (
            last.controller === 'Admin' &&
            last.action === 'page' &&
            ['upgrade', 'extensions'].includes(pageAction)
        ) {
			logger.debug(`checkBypass(): pageAction → ${pageAction}`);
		logger.debug('<<< Exiting checkBypass()');
            return true;
        }

        return false;
    }

    /**
     * @private
     * @param {boolean} [isFirstCheck]
     */
    async checkUpdates(isFirstCheck) {
		logger.debug(`>>> Entering checkUpdates(isFirstCheck=${isFirstCheck})`);
        if (this.checkBypass()) {
            return;
        }

        /** @type {number} */
        const count = await Espo.Ajax.getRequest('Notification/action/notReadCount');
		logger.debug(`checkUpdates(isFirstCheck=${isFirstCheck}): count → ${count}`);

        if (!isFirstCheck && count > this.unreadCount) {
            const blockSound = localStorage.getItem('messageBlockPlayNotificationSound');
			logger.debug(`checkUpdates(isFirstCheck=${isFirstCheck}): blockSound → ${blockSound}`);

            if (!blockSound) {
                this.playSound();

                localStorage.setItem('messageBlockPlayNotificationSound', 'true');

                setTimeout(() => {
                    delete localStorage['messageBlockPlayNotificationSound'];
                }, this.notificationsCheckInterval * 1000);
            }
        }

        this.unreadCount = count;

		logger.debug(`checkUpdates(isFirstCheck=${isFirstCheck}): this.unreadCount → ${this.unreadCount}`);
        if (count) {
            this.showNotRead(count);

            return;
        }

        this.hideNotRead();
		logger.debug(`<<< Exiting checkUpdates(isFirstCheck=${isFirstCheck})`);
    }

    runCheckUpdates(isFirstCheck) {
		logger.debug(`>>> Entering runCheckUpdates(isFirstCheck=${isFirstCheck})`);
        this.checkUpdates(isFirstCheck);

        if (this.useWebSocket) {
            this.initWebSocketCheckUpdates();

            return;
        }

        this.timeout = setTimeout(
            () => this.runCheckUpdates(),
            this.notificationsCheckInterval * 1000
        );
		logger.debug(`<<< Exiting runCheckUpdates(isFirstCheck=${isFirstCheck})`);
    }

    /**
     * @private
     */
    initWebSocketCheckUpdates() {
		logger.debug('>>> Entering initWebSocketCheckUpdates()');
        let isBlocked = false;
        let hasBeenBlocked = false;

        const onWebSocketNewNotification = () => {
			logger.debug('>>> Entering onWebSocketNewNotification()');
            if (isBlocked) {
                hasBeenBlocked = true;

                return;
            }

            this.checkUpdates();

            isBlocked = true;

            setTimeout(() => {
                const reRun = hasBeenBlocked;

                isBlocked = false;
                hasBeenBlocked = false;

                if (reRun) {
                    onWebSocketNewNotification();
                }

            }, this.waitInterval * 1000);
			logger.debug('<<< Exiting onWebSocketNewNotification()');
        };

        this.webSocketManager.subscribe('newNotification', () => onWebSocketNewNotification());
        this.webSocketManager.subscribeToReconnect(onWebSocketNewNotification);

        this.once('remove', () => this.webSocketManager.unsubscribe('newNotification'));
        this.once('remove', () => this.webSocketManager.unsubscribeFromReconnect(onWebSocketNewNotification));
		logger.debug('<<< Exiting initWebSocketCheckUpdates()');
    }

    /**
     * @private
     * @return {boolean}
     */
    hasGroupedPopupNotifications() {
		logger.debug('>>> Entering hasGroupedPopupNotifications()');
        for (const name in this.popupNotificationsData) {
            const data = this.popupNotificationsData[name] || {};
			logger.debug(`hasGroupedPopupNotifications(): data → ${data}`);

            if (!data.grouped) {
                continue;
            }

            if (data.portalDisabled && this.getUser().isPortal()) {
                continue;
            }

		logger.debug('<<< Exiting hasGroupedPopupNotifications()');
            return true;
        }

        return false;
    }

    /**
     * @private
     */
    checkGroupedPopupNotifications() {
		logger.debug('>>> Entering checkGroupedPopupNotifications()');
        if (!this.checkBypass()) {
            Espo.Ajax.getRequest('PopupNotification/action/grouped')
                .then(result => {
                    for (const type in result) {
                        const list = result[type];

                        list.forEach(item => this.showPopupNotification(type, item));
                    }
                });
        }

        if (this.useWebSocket) {
            return;
        }

        this.groupedTimeout = setTimeout(
            () => this.checkGroupedPopupNotifications(),
            this.groupedCheckInterval * 1000
        );
		logger.debug('<<< Exiting checkGroupedPopupNotifications()');
    }

    checkPopupNotifications(name, isNotFirstCheck) {
		logger.debug(`>>> Entering checkPopupNotifications(name=${name},isNotFirstCheck=${isNotFirstCheck})`);
        const data = this.popupNotificationsData[name] || {};

		logger.debug(`checkPopupNotifications(name=${name},isNotFirstCheck=${isNotFirstCheck}): data → ${data}`);
        const url = data.url;
        const interval = data.interval;
        const disabled = data.disabled || false;

        if (disabled) {
            return;
        }

        if (data.portalDisabled && this.getUser().isPortal()) {
            return;
        }

        const useWebSocket = this.useWebSocket && data.useWebSocket;

        if (useWebSocket) {
            const category = 'popupNotifications.' + (data.webSocketCategory || name);
			logger.debug(`checkPopupNotifications(name=${name},isNotFirstCheck=${isNotFirstCheck}): category → ${category}`);

            this.webSocketManager.subscribe(category, (c, response) => {
                if (!response.list) {
                    return;
                }

                response.list.forEach(item => {
                    this.showPopupNotification(name, item);
                });
            });
        }

        if (data.grouped) {
            return;
        }

        if (!url) {
            return;
        }

        if (!interval) {
            return;
        }

        (
            new Promise(resolve => {
                if (this.checkBypass()) {
                    resolve();

                    return;
                }

                Espo.Ajax
                    .getRequest(url)
                    .then(list =>
                        list.forEach(item =>
                            this.showPopupNotification(name, item, isNotFirstCheck)
                        )
                    )
                    .finally(() => resolve());
            })
        )
        .then(() => {
            if (useWebSocket) {
                return;
            }

            this.popupTimeouts[name] = setTimeout(
                () => this.checkPopupNotifications(name, true),
                interval * 1000
            );
        });
		logger.debug(`<<< Exiting checkPopupNotifications(name=${name},isNotFirstCheck=${isNotFirstCheck})`);
    }

    /**
     * @private
     * @param {string} name
     * @param {Record} data
     * @param {boolean} isNotFirstCheck
     */
    async showPopupNotification(name, data, isNotFirstCheck = false) {
		logger.debug(`>>> Entering showPopupNotification(name=${name},data=${data},isNotFirstCheck=${isNotFirstCheck})`);
        const viewName = this.popupNotificationsData[name].view;

        if (!viewName) {
            return;
        }

        let id;

        const notificationId = data.id || null;

        if (notificationId) {
            id = name + '_' + notificationId;

            if (this.shownNotificationIds.includes(id)) {
                const notificationView = this.getPopupNotificationView(id);
				logger.debug(`showPopupNotification(name=${name},data=${data},isNotFirstCheck=${isNotFirstCheck}): notificationView → ${notificationView}`);

                if (notificationView) {
                    notificationView.trigger('update-data', data.data);
                }

                return;
            }

            if (this.closedNotificationIds.includes(notificationId)) {
                return;
            }
        } else {
            id = this.lastId++;
        }

        this.shownNotificationIds.push(id);

        /** @type {import('views/popup-notification').default} */
        let view;

        view = /** @type {import('views/popup-notification').default} */
            await this.createView(`popup-${id}`, viewName, {
                notificationData: data.data ?? {},
                notificationId: data.id,
                id: id,
                isFirstCheck: !isNotFirstCheck,
                onCollapse: () => {
                    this.collapsePopupNotification(id);
                },
                onExpand: () => {
                    this.expandPopupNotification(id);
                },
            });

        this.popupNotificationsContainer.classList.remove('hidden');

        this.listenTo(view, 'remove', () => {
            this.markPopupRemoved(id);

            localStorage.setItem('messageClosePopupNotificationId', id);
        });

        if (data.id && this.getStorage().get('state', this.getCollapsedStorageKey(id))) {
            this.collapsePopupNotification(id, true);

            return;
        }

        await view.render();
		logger.debug(`<<< Exiting showPopupNotification(name=${name},data=${data},isNotFirstCheck=${isNotFirstCheck})`);
    }

    /**
     * @private
     * @param {string} id
     * @param {boolean} silent
     */
    collapsePopupNotification(id, silent = false) {
		logger.debug(`>>> Entering collapsePopupNotification(id=${id},silent=${silent})`);
        const view = this.getPopupNotificationView(id);

		logger.debug(`collapsePopupNotification(id=${id},silent=${silent}): view → ${view}`);
        if (!view) {
            return;
        }

        if (!silent || !view.isCollapsed) {
            this.modalBarProvider.get()?.addModalView(view, {
                title: view.getTitle() ?? this.translate('Notification'),
            });
        }

        if (silent) {
            view.makeCollapsed();

            return;
        }

        localStorage.setItem('messageCollapsePopupNotificationId', id);

        this.getStorage().set('state', this.getCollapsedStorageKey(id), true);
		logger.debug(`<<< Exiting collapsePopupNotification(id=${id},silent=${silent})`);
    }

    /**
     * @private
     * @param {string} id
     * @param {boolean} silent
     */
    expandPopupNotification(id, silent = false) {
		logger.debug(`>>> Entering expandPopupNotification(id=${id},silent=${silent})`);
        const view = this.getPopupNotificationView(id);

		logger.debug(`expandPopupNotification(id=${id},silent=${silent}): view → ${view}`);
        if (!view) {
            return;
        }

        if (!silent || view.isCollapsed) {
            this.modalBarProvider.get()?.removeModalView(view);
        }

        if (silent) {
            view.makeExpanded();

            return;
        }

        localStorage.setItem('messageExpandPopupNotificationId', id);

        this.getStorage().clear('state', this.getCollapsedStorageKey(id));
		logger.debug(`<<< Exiting expandPopupNotification(id=${id},silent=${silent})`);
    }

    /**
     * @private
     * @param {string} id
     * @return {string}
     */
    getCollapsedStorageKey(id) {
		logger.debug(`>>> Entering getCollapsedStorageKey(id=${id})`);
		logger.debug(`<<< Exiting getCollapsedStorageKey(id=${id})`);
        return `popupNotificationCollapsed-${id}`;
    }

    /**
     * @private
     * @param {string} id
     * @return {import('views/popup-notification').default}
     */
    getPopupNotificationView(id) {
		logger.debug(`>>> Entering getPopupNotificationView(id=${id})`);
		logger.debug(`<<< Exiting getPopupNotificationView(id=${id})`);
        return this.getView(`popup-${id}`);
    }

    /**
     * @private
     * @param {string} id
     */
    markPopupRemoved(id) {
		logger.debug(`>>> Entering markPopupRemoved(id=${id})`);
        const index = this.shownNotificationIds.indexOf(id);

        if (index > -1) {
            this.shownNotificationIds.splice(index, 1);
        }

        if (this.shownNotificationIds.length === 0 && this.popupNotificationsContainer) {
            this.popupNotificationsContainer.classList.add('hidden')
        }

        this.closedNotificationIds.push(id);
		logger.debug(`<<< Exiting markPopupRemoved(id=${id})`);
    }

    broadcastNotificationsRead() {
		logger.debug('>>> Entering broadcastNotificationsRead()');
        if (!this.useWebSocket) {
            return;
        }

        this.isBroadcastingNotificationRead = true;

		logger.debug(`broadcastNotificationsRead(): this.isBroadcastingNotificationRead → ${this.isBroadcastingNotificationRead}`);
        localStorage.setItem('messageNotificationRead', 'true');

        setTimeout(() => {
            this.isBroadcastingNotificationRead = false;
            delete localStorage['messageNotificationRead'];
        }, 500);
		logger.debug('<<< Exiting broadcastNotificationsRead()');
    }

    showNotifications() {
		logger.debug('>>> Entering showNotifications()');
        this.closeNotifications();

        const $container = $('<div>').attr('id', 'notifications-panel');

        $container.appendTo(this.$el.find('.notifications-panel-container'));

        this.createView('panel', 'views/notification/panel', {
            fullSelector: '#notifications-panel',
        }).then(async view => {
            await view.render();

            new WindowPanelHelper(view);

            this.$el.closest('.navbar-body').removeClass('in');

            this.listenTo(view, 'all-read', () => {
                this.hideNotRead();
                this.$el.find('.badge-circle-warning').remove();
                this.broadcastNotificationsRead();
            });

            this.listenTo(view, 'collection-fetched', () => {
                this.checkUpdates();
                this.broadcastNotificationsRead();
            });

            this.listenToOnce(view, 'close', () => {
                this.closeNotifications();
            });
        });

        const $document = $(document);

        $document.on('mouseup.notification', e => {
            if (
                !$container.is(e.target) &&
                $container.has(e.target).length === 0 &&
                !$(e.target).closest('div.modal-dialog').length &&
                !e.target.classList.contains('modal')
            ) {
                this.closeNotifications();
            }
        });

        if (window.innerWidth < this.getThemeManager().getParam('screenWidthXs')) {
            this.listenToOnce(this.getRouter(), 'route', () => {
                this.closeNotifications();
            });
			logger.debug('<<< Exiting showNotifications()');
        }
    }

    closeNotifications() {
		logger.debug('>>> Entering closeNotifications()');
        const $container = $('#notifications-panel');

        $container.remove();

        const $document = $(document);

        if (this.hasView('panel')) {
            this.getView('panel').remove();
        }

        $document.off('mouseup.notification');
		logger.debug('<<< Exiting closeNotifications()');
    }
}

export default NotificationBadgeView;
