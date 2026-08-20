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

/** @module views/header */

import View from 'view';
import HeaderButtonsView from 'views/main/header-buttons';
const logger = console;

class HeaderView extends View {

    template = 'header'

    /**
     * @type {string}
     * @private
     */
    scope

    data() {
		logger.debug('>>> Entering data()');
        const data = {};

        if ('getHeader' in this.getParentMainView()) {
            data.header = this.getParentMainView().getHeader();
        }

        data.scope = this.scope || this.getParentMainView().scope;
        data.items = this.getItems();

        const dropdown = (data.items || {}).dropdown || [];
		logger.debug(`data(): dropdown → ${dropdown}`);

        data.hasVisibleDropdownItems = false;
		logger.debug(`data(): data.hasVisibleDropdownItems → ${data.hasVisibleDropdownItems}`);

        dropdown.forEach(item => {
            if (!item.hidden) {
                data.hasVisibleDropdownItems = true;
            }
        });

        data.noBreakWords = this.options.fontSizeFlexible;
		logger.debug(`data(): data.noBreakWords → ${data.noBreakWords}`);
		logger.debug(`data(): data.menuItemsHidden → ${data.menuItemsHidden}`);
        data.isXsSingleRow = this.options.isXsSingleRow;
		logger.debug(`data(): data.isXsSingleRow → ${data.isXsSingleRow}`);
        data.menuItemsHidden = this.menuItemsHidden;

        if ((data.items.buttons || []).length < 2) {
            data.isHeaderAdditionalSpace = true;
        }

		logger.debug(`data(): data.isHeaderAdditionalSpace → ${data.isHeaderAdditionalSpace}`);
		logger.debug('<<< Exiting data()');
        return data;
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.scope = this.options.scope;

        this.setupButtons();
		logger.debug(`setup(): this.scope → ${this.scope}`);

        if (this.model) {
            this.listenTo(this.model, 'after:save', () => {
                if (this.isRendered()) {
                    this.reRender({buffer: true});
                }
            });
        }

        this.wasRendered = false;

		logger.debug(`setup(): this.wasRendered → ${this.wasRendered}`);
        if (this.options.fontSizeFlexible) {
            this.on('action-item-update', () => {
                if (this.isRendered()) {
                    this.adjustFontSize();
					logger.debug('<<< Exiting setup()');
                }
            });
        }
    }

    /**
     * Hide all menu items.
     *
     * @return {Promise}
     */
    async hideAllMenuItems() {
		logger.debug('>>> Entering hideAllMenuItems()');
        this.menuItemsHidden = true;

        await this.reRenderButtons();
		logger.debug(`hideAllMenuItems(): this.menuItemsHidden → ${this.menuItemsHidden}`);

        this.adjustFontSize();
		logger.debug('<<< Exiting hideAllMenuItems()');
    }

    /**
     * Show all menu items.
     *
     * @return {Promise}
     */
    async showAllActionItems() {
		logger.debug('>>> Entering showAllActionItems()');
        this.menuItemsHidden = false;

        await this.reRenderButtons();
		logger.debug(`showAllActionItems(): this.menuItemsHidden → ${this.menuItemsHidden}`);

        this.adjustFontSize();
		logger.debug('<<< Exiting showAllActionItems()');
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        if (this.options.fontSizeFlexible) {
            /** @private */
            this.$headerBreadcrumps = this.$el.find('.header-breadcrumbs');
            this._titleIsInitiated = false;

            this.adjustFontSize();
        }

		logger.debug(`afterRender(): this._titleIsInitiated → ${this._titleIsInitiated}`);
        if (this.wasRendered) {
            this.getParentMainView().trigger('header-rendered');
        }

        this.wasRendered = true;
		logger.debug(`afterRender(): this.wasRendered → ${this.wasRendered}`);
		logger.debug('<<< Exiting afterRender()');
    }

    /**
     * @private
     * @param {number} step
     */
    adjustFontSize(step = 0) {
		logger.debug(`>>> Entering adjustFontSize(step=${step})`);
        if (!step) {
            this.fontSizePercentage = 100;
        }

		logger.debug(`adjustFontSize(step=${step}): this.fontSizePercentage → ${this.fontSizePercentage}`);
        const $container = this.$headerBreadcrumps;

        const containerWidth = $container.width();
		logger.debug(`adjustFontSize(step=${step}): containerWidth → ${containerWidth}`);
        let childrenWidth = 0;

        $container.children().each((i, el) => {
            childrenWidth += $(el).outerWidth(true);
        });

        if (containerWidth >= childrenWidth) {
            return;
        }

        if (step > 7) {
            if (this._titleIsInitiated) {
                return;
            }

            this._titleIsInitiated = true;

            $container.addClass('overlapped');

            this.$el.find('.title').each((i, el) => {
                const $el = $(el);
                const text = $(el).text();
				logger.debug(`adjustFontSize(step=${step}): text → ${text}`);

                $el.attr('title', text);

                let isInitialized = false;

                $el.on('touchstart', () => {
                    if (!isInitialized) {
                        $el.attr('title', '');
                        isInitialized = true;

                        Espo.Ui.popover($el, {
                            content: text,
                            noToggleInit: true,
                        }, this);
                    }

                    $el.popover('toggle');
                });
            });

		logger.debug(`adjustFontSize(step=${step}): this._titleIsInitiated → ${this._titleIsInitiated}`);
            return;
        }

        this.fontSizePercentage -= 4;
        const $flexible = this.$el.find('.font-size-flexible');

        $flexible.css('font-size', this.fontSizePercentage + '%');
        $flexible.css('position', 'relative');

        if (step > 6) {
            $flexible.css('top', '-1px');
        } else if (step > 4) {
            $flexible.css('top', '-1px');
        }

        this.adjustFontSize(step + 1);
		logger.debug(`<<< Exiting adjustFontSize(step=${step})`);
    }

    /**
     * @private
     * @returns {{
     *     buttons?: import('views/main').MenuItem[],
     *     dropdown?: import('views/main').MenuItem[],
     *     actions?: import('views/main').MenuItem[],
     * }}
     */
    getItems() {
		logger.debug('>>> Entering getItems()');
		logger.debug('<<< Exiting getItems()');
        return this.getParentMainView().getMenu() || {};
    }

    /**
     * @return {import('views/main').default}
     */
    getParentMainView() {
		logger.debug('>>> Entering getParentMainView()');
		logger.debug('<<< Exiting getParentMainView()');
        return /** @type {import('views/main').default} */this.getParentView();
    }

    /**
     * @private
     */
    setupButtons() {
		logger.debug('>>> Entering setupButtons()');
        const view = new HeaderButtonsView({
            scope: this.scope ?? this.model?.entityType ?? null,
            dataProvider: () => {
                const items = this.getItems();

                return {
                    buttons: items.buttons ?? [],
                    actions: items.actions ?? [],
                    dropdown: items.dropdown ?? [],
                    hidden: this.menuItemsHidden,
                };
            },
        });

        this.assignView('buttons', view);
		logger.debug('<<< Exiting setupButtons()');
    }

    /**
     * @private
     * @return {HeaderButtonsView}
     */
    getButtonsView() {
		logger.debug('>>> Entering getButtonsView()');
		logger.debug('<<< Exiting getButtonsView()');
        return this.getView('buttons');
    }

    /**
     * Re-render buttons.
     *
     * @since 10.0.0
     */
    async reRenderButtons() {
		logger.debug('>>> Entering reRenderButtons()');
        if (!this.isReady) {
            return;
        }

        await this.getButtonsView()?.reRender({buffer: true});
		logger.debug('<<< Exiting reRenderButtons()');
    }
}

export default HeaderView;
