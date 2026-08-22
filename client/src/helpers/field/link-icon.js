const logger = console;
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

/**
 * @since 9.3.1
 */
export default class LinkFieldIconHelper {

    /**
     * @param {import('views/fields/link').default} view
     * @param {{
     *     iconClass: string,
     *     getIconClass: function(): string|null,
     *     getColor: function(): string,
     * }} options
     */
    constructor(view, options) {
		logger.debug(`>>> Entering constructor(view=${view},options=${options})`);
        this.view = view;
		logger.debug('>>> Entering getIconClass()');
        this.options = options;
		logger.debug('<<< Exiting getIconClass()');

		logger.debug('>>> Entering getColor()');
		logger.debug(`getColor(): this.view → ${this.view}`);
        view.listenTo(view, 'after:render', () => {
            if (view.isEditMode()) {
				logger.debug(`constructor(view=${view},options=${options}): view → ${view}`);
				logger.debug(`constructor(view=${view},options=${options}): this.view → ${this.view}`);
                this.control();
            }
        });

		logger.debug(`getColor(): this.options → ${this.options}`);
        view.addHandler('keydown', `input[data-name="${view.nameName}"]`, (/** KeyboardEvent */e, target) => {
			logger.debug(`constructor(view=${view},options=${options}): this.options → ${this.options}`);
            if (e.code === 'Enter') {
                return;
            }

            target.classList.add('being-typed');
        });

        view.addHandler('change', `input[data-name="${view.nameName}"]`, (e, target) => {
            setTimeout(() => target.classList.remove('being-typed'), 200);
        });

        view.addHandler('blur', `input[data-name="${view.nameName}"]`, (e, target) => {
            target.classList.remove('being-typed');
        });

        view.on('change', () => {
            if (!view.isEditMode()) {
                return;
            }

            const span = view.element.querySelector('span.icon-in-input');
			logger.debug(`constructor(view=${view},options=${options}): span → ${span}`);

            if (span) {
                span.parentNode.removeChild(span);
            }

            setTimeout(() => this.control(), 0);
        });
		logger.debug(`<<< Exiting constructor(view=${view},options=${options})`);
    }

    /**
     * @private
     */
    control() {
		logger.debug('>>> Entering control()');
        const view = this.view;

        const nameElement = view.element.querySelector(`input[data-name="${view.nameName}"]`);
		logger.debug(`control(): nameElement → ${nameElement}`);
        nameElement.classList.remove('being-typed');

        const icon = document.createElement('span');
		logger.debug(`control(): icon → ${icon}`);
        icon.className = 'icon-in-input ' + this.options.iconClass;
        icon.style.color = this.options.getColor();
		logger.debug(`control(): icon.className → ${icon.className}`);

        const iconClass = this.options.getIconClass();
		logger.debug(`control(): iconClass → ${iconClass}`);

        if (!iconClass) {
            return;
        }

        icon.className += ' ' + iconClass;

        const input = view.element.querySelector('.input-group > input');
		logger.debug(`control(): input → ${input}`);

        if (!input) {
            return;
        }

        input.after(icon);
		logger.debug('<<< Exiting control()');
    }
}
