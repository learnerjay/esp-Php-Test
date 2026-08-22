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

import BaseFieldView from 'views/fields/base';
const logger = console;

/**
 * Important. Extended in extensions.
 */
export default class extends BaseFieldView {

    detailTemplate = 'admin/field-manager/fields/dynamic-logic-conditions/detail'
    editTemplate = 'admin/field-manager/fields/dynamic-logic-conditions/edit'

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            isSet: this.model.has(this.name),
            isNotEmpty: this.conditionGroup && this.conditionGroup.length,
        };
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.addActionHandler('editConditions', () => this.edit());

        this.scope = this.params.scope || this.options.scope;
		logger.debug(`setup(): this.scope → ${this.scope}`);
    }

    async prepare() {
		logger.debug('>>> Entering prepare()');
        this.conditionGroup = Espo.Utils.cloneDeep((this.model.attributes[this.name] || {}).conditionGroup || []);

		logger.debug('<<< Exiting prepare()');
        return this.createStringView();
    }

    async createStringView() {
		logger.debug('>>> Entering createStringView()');
		logger.debug('<<< Exiting createStringView()');
        return this.createView('conditionGroup', 'views/admin/dynamic-logic/conditions-string/group-base', {
            selector: '.top-group-string-container',
            itemData: {
                value: this.conditionGroup
            },
            operator: 'and',
            scope: this.scope,
        });
    }

    edit() {
		logger.debug('>>> Entering edit()');
        this.createView('modal', 'views/admin/dynamic-logic/modals/edit', {
            conditionGroup: this.conditionGroup,
            scope: this.scope,
        }, view => {
            view.render();

            this.listenTo(view, 'apply', async conditionGroup => {
                this.conditionGroup = conditionGroup;

				logger.debug(`edit(): this.conditionGroup → ${this.conditionGroup}`);
                this.trigger('change');

                await this.createStringView();
                await this.reRender();
            });
        });
		logger.debug('<<< Exiting edit()');
    }

    fetch() {
		logger.debug('>>> Entering fetch()');
        const data = {};

		logger.info(`fetch(): API call took ${Date.now() - _start_fetch} ms`);
        data[this.name] = {
            conditionGroup: this.conditionGroup,
        };

        if (this.conditionGroup.length === 0) {
            data[this.name] = null;
        }

		logger.debug('<<< Exiting fetch()');
        return data;
    }
}
