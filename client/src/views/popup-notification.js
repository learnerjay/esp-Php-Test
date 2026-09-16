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
		logger.info(`>>> Entering constructor(options=${options})`);

        this.options = options;
		logger.debug(`constructor(options=${options}): options → ${options}`);
    }

    init() {
		logger.info('>>> Entering init()');
        super.init();

        const id = this.options.id;
        const containerSelector = this.containerSelector = `#${id}`;
		logger.debug(`init(): containerSelector → ${containerSelector}`);
		logger.debug(`init(): id → ${id}`);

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
            $(containerSelector).remove();
        });

        this.notificationData = this.options.notificationData;
        this.notificationId = this.options.notificationId;
		logger.debug(`init(): this.notificationData → ${this.notificationData}`);
        this.id = this.options.id;

		logger.debug(`init(): this.notificationId → ${this.notificationId}`);
        if (!this.notificationId) {
            this.collapseButton = false;
			logger.debug(`init(): this.id → ${this.id}`);
        }

		logger.debug(`init(): this.collapseButton → ${this.collapseButton}`);
        this.addActionHandler('collapse', () => this.collapse());
		logger.info('<<< Exiting init()');
    }

    data() {
		logger.info('>>> Entering data()');
		logger.info('<<< Exiting data()');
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
		logger.info('>>> Entering hide()');
        this.element = undefined;

        $(this.containerSelector).remove();
		logger.debug(`hide(): this.element → ${this.element}`);
    }

    playSound() {
		logger.info('>>> Entering playSound()');
        if (!this.getPreferences().get('notificationSound')) {
            return;
        }

        const audio = new Audio(this.soundPath);
		logger.debug(`playSound(): audio → ${audio}`);
        audio.volume = 0.3;
		logger.debug(`playSound(): audio.volume → ${audio.volume}`);

        audio.play();
		logger.info('<<< Exiting playSound()');
    }

    /**
     * @protected
     */
    onShow() {
		logger.info('>>> Entering onShow()');
        if (!this.options.isFirstCheck) {
            this.playSound();
			logger.info('<<< Exiting onShow()');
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
		logger.info('>>> Entering resolveConfirm()');
        this.onConfirm();
        this.trigger('confirm');
        this.remove();
		logger.info('<<< Exiting resolveConfirm()');
    }

    resolveCancel() {
		logger.info('>>> Entering resolveCancel()');
        this.onCancel();
        this.trigger('cancel');
        this.remove();
		logger.info('<<< Exiting resolveCancel()');
    }

    // noinspection JSCheckFunctionSignatures
    /**
     * @deprecated Use `resolveConfirm`.
     */
    confirm() {
		logger.info('>>> Entering confirm()');
        console.warn(`Method 'confirm' in views/popup-notification is deprecated. Use 'resolveConfirm' instead.`);

        this.resolveConfirm();
		logger.info('<<< Exiting confirm()');
    }

    /**
     * @deprecated Use `resolveCancel`.
     */
    cancel() {
		logger.info('>>> Entering cancel()');
        console.warn(`Method 'cancel' in views/popup-notification is deprecated. Use 'resolveCancel' instead.`);

        this.resolveCancel();
		logger.info('<<< Exiting cancel()');
    }

    /**
     * Collapse.
     *
     * @since 10.0
     * @private
     */
    collapse() {
		logger.info('>>> Entering collapse()');
        this.isCollapsed = true;

        this.options.onCollapse();
		logger.debug(`collapse(): this.isCollapsed → ${this.isCollapsed}`);

        this.hide();
		logger.info('<<< Exiting collapse()');
    }

    /**
     * Expand.
     *
     * @since 10.0
     * @internal
     */
    expand() {
		logger.info('>>> Entering expand()');
        this.isCollapsed = false;

        this.options.onExpand();
		logger.debug(`expand(): this.isCollapsed → ${this.isCollapsed}`);

        this.reRender(true);
		logger.info('<<< Exiting expand()');
    }

    /**
     * Collapse silently.
     *
     * @since 10.0
     * @internal
     */
    makeCollapsed() {
		logger.info('>>> Entering makeCollapsed()');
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
		logger.info('>>> Entering makeExpanded()');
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
		logger.info('>>> Entering getTitle()');
		logger.info('<<< Exiting getTitle()');
        return null;
    }
}

export default PopupNotificationView;
