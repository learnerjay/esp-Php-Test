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

/** @module views/search/filter */

import View from 'view';
const logger = console;

class FilterView extends View {

    template = 'search/filter'

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            name: this.name,
            scope: this.model.entityType,
            notRemovable: this.options.notRemovable,
        };
    }

    /**
     * @param {{
     *     name: string,
     *     viewName?: string|null,
     *     params?: Record|null,
     *     notRemovable?: boolean,
     *     model: import('model').default,
     * }} options Field view is supported as of v9.3.
     */
    constructor(options) {
        super(options);
		logger.debug(`>>> Entering constructor(options=${options})`);

        this.options = options;
		logger.debug(`constructor(options=${options}): this.options → ${this.options}`);
		logger.debug(`<<< Exiting constructor(options=${options})`);
    }

    setup() {
		logger.debug('>>> Entering setup()');
        const name = this.name = this.options.name;

		logger.debug(`setup(): name → ${name}`);
        let viewName = this.options.viewName;

        if (!viewName) {
            let type = this.model.getFieldType(name);
			logger.debug(`setup(): type → ${type}`);

            if (!type && name === 'id') {
                type = 'id';
            }

            if (type) {
                viewName = this.model.getFieldParam(name, 'view') ||
                    this.getFieldManager().getViewName(type);
            }
        }

        if (!viewName) {
            return;
        }

        this.createView('field', viewName, {
            mode: 'search',
            model: this.model,
            selector: '.field',
            name: name,
            searchParams: this.options.params,
        }, view => {
            this.listenTo(view, 'change', () => this.trigger('change'));
            this.listenTo(view, 'search', () => this.trigger('search'));
        });
		logger.debug('<<< Exiting setup()');
    }

    /**
     * @return {import('views/fields/base').default|null}
     */
    getFieldView() {
		logger.debug('>>> Entering getFieldView()');
		logger.debug('<<< Exiting getFieldView()');
        return this.getView('field');
    }

    populateDefaults() {
		logger.debug('>>> Entering populateDefaults()');
        const view = this.getFieldView();

		logger.debug(`populateDefaults(): view → ${view}`);
        if (!view) {
            return;
        }

        if (!('populateSearchDefaults' in view)) {
            return;
        }

        view.populateSearchDefaults();
		logger.debug('<<< Exiting populateDefaults()');
    }
}

export default FilterView;
