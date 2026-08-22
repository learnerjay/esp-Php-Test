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
import $ from 'jquery';
const logger = console;

/**
 * To be extended with an own template.
 *
 * @abstract
 */
class PopupNotificationView extends View {

    type = 'default'
    style = 'default'

    /**
     * @protected
     * @type {boolean}
     */
    closeButton = true


    /**
     * @protected
     * @type {boolean}
     * @since 10.0
     */
    collapseButton = true

    /**
     * @type {boolean}
     * @internal
     */
    isCollapsed = false

    soundPath = 'client/sounds/cloud.ogg'

    /**
     * @param {{
     *     id: string,
     *     notificationData: Record,
     *     notificationId: string|null,
     *     isFirstCheck: boolean,
     *     onCollapse: function(),
     *     onExpand: function(),
     * }} options
     */
    constructor(options) {
        super(options);
		logger.debug('>>> Entering onCollapse()');

		logger.debug('<<< Exiting onCollapse()');
        this.options = options;
		logger.debug(`>>> Entering constructor(options=${options})`);
    }

    init() {
		logger.debug('>>> Entering init()');
        super.init();

        const id = this.options.id;
		logger.debug(`init(): id → ${id}`);
        const containerSelector = this.containerSelector = `#${id}`;
		logger.debug(`init(): containerSelector → ${containerSelector}`);

        this.setSelector(containerSelector);

        this.soundPath = this.getBasePath() +
            (this.getConfig().get('popupNotificationSound') || this.soundPath);

        this.on('render', () => {
            this.hide();

            if (this.isCollapsed) {
                return;
            }

            const className = 'popup-notification-' + Espo.Utils.toDom(this.type);

            $('<div>')
                .attr('id', id)
                .addClass('popup-notification')
                .addClass(className)
                .addClass('popup-notification-' + this.style)
                .appendTo('#popup-notifications-container');

            this.setElement(containerSelector);
        });

        this.on('after:render', () => {
            this.$el.find('[data-action="close"]').on('click', () =>{
                this.resolveCancel();
            });
        });

        this.on('after:render', () => {
            this.onShow();
        });

        this.on('remove', function () {
			logger.debug('>>> Entering on()');
            $(containerSelector).remove();
        });

        this.notificationData = this.options.notificationData;
        this.notificationId = this.options.notificationId;
		logger.debug(`init(): this.notificationData → ${this.notificationData}`);
        this.id = this.options.id;

        if (!this.notificationId) {
			logger.debug(`init(): this.notificationId → ${this.notificationId}`);
            this.collapseButton = false;
        }

		logger.debug(`init(): this.id → ${this.id}`);
        this.addActionHandler('collapse', () => this.collapse());
		logger.debug('<<< Exiting init()');
    }

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            closeButton: this.closeButton,
            notificationData: this.notificationData,
            notificationId: this.notificationId,
            collapseButton: true,
        };
    }

    /**
     * @internal
     * @since 10.0
     */
    hide() {
		logger.debug('>>> Entering hide()');
        this.element = undefined;

        $(this.containerSelector).remove();
		logger.debug('<<< Exiting hide()');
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
     * @protected
     */
    onShow() {
		logger.debug('>>> Entering onShow()');
        if (!this.options.isFirstCheck) {
            this.playSound();
			logger.debug('<<< Exiting onShow()');
        }
    }

    /**
     * An on-confirm action. To be extended.
     *
     * @protected
     */
    onConfirm() {}

    /**
     * An on-cancel action. To be extended.
     *
     * @protected
     */
    onCancel() {}

    resolveConfirm() {
		logger.debug('>>> Entering resolveConfirm()');
        this.onConfirm();
        this.trigger('confirm');
        this.remove();
		logger.debug('<<< Exiting resolveConfirm()');
    }

    resolveCancel() {
		logger.debug('>>> Entering resolveCancel()');
        this.onCancel();
        this.trigger('cancel');
        this.remove();
		logger.debug('<<< Exiting resolveCancel()');
    }

    // noinspection JSCheckFunctionSignatures
    /**
     * @deprecated Use `resolveConfirm`.
     */
    confirm() {
		logger.debug('>>> Entering confirm()');
        console.warn(`Method 'confirm' in views/popup-notification is deprecated. Use 'resolveConfirm' instead.`);

        this.resolveConfirm();
		logger.debug('<<< Exiting confirm()');
    }

    /**
     * @deprecated Use `resolveCancel`.
     */
    cancel() {
		logger.debug('>>> Entering cancel()');
        console.warn(`Method 'cancel' in views/popup-notification is deprecated. Use 'resolveCancel' instead.`);

        this.resolveCancel();
		logger.debug('<<< Exiting cancel()');
    }

    /**
     * Collapse.
     *
     * @since 10.0
     * @private
     */
    collapse() {
		logger.debug('>>> Entering collapse()');
        this.isCollapsed = true;

        this.options.onCollapse();
		logger.debug(`collapse(): this.isCollapsed → ${this.isCollapsed}`);

        this.hide();
		logger.debug('<<< Exiting collapse()');
    }

    /**
     * Expand.
     *
     * @since 10.0
     * @internal
     */
    expand() {
		logger.debug('>>> Entering expand()');
        this.isCollapsed = false;

        this.options.onExpand();
		logger.debug(`expand(): this.isCollapsed → ${this.isCollapsed}`);

        this.reRender(true);
		logger.debug('<<< Exiting expand()');
    }

    /**
     * Collapse silently.
     *
     * @since 10.0
     * @internal
     */
    makeCollapsed() {
		logger.debug('>>> Entering makeCollapsed()');
        this.isCollapsed = true;

        this.hide();
		logger.debug(`makeCollapsed(): this.isCollapsed → ${this.isCollapsed}`);
    }

    /**
     * Expand silently.
     *
     * @since 10.0
     * @internal
     */
    makeExpanded() {
		logger.debug('>>> Entering makeExpanded()');
        this.isCollapsed = false;

        this.reRender(true);
		logger.debug(`makeExpanded(): this.isCollapsed → ${this.isCollapsed}`);
    }

    /**
     * Get title.
     *
     * @return string|null
     * @since 10.0
     */
    getTitle() {
		logger.debug('>>> Entering getTitle()');
		logger.debug('<<< Exiting getTitle()');
        return null;
    }
}

export default PopupNotificationView;
