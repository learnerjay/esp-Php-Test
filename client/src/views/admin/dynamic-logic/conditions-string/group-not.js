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

import DynamicLogicConditionsStringGroupBaseView from 'views/admin/dynamic-logic/conditions-string/group-base';
const logger = console;

export default class DynamicLogicConditionsStringGroupNotView extends DynamicLogicConditionsStringGroupBaseView {

    template = 'admin/dynamic-logic/conditions-string/group-not'

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            viewKey: this.viewKey,
            operator: this.operator,
        };
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.level = this.options.level || 0;
        this.number = this.options.number || 0;
        this.scope = this.options.scope;
		logger.debug(`setup(): this.level → ${this.level}`);
        this.operator = this.options.operator || this.operator;
        this.itemData = this.options.itemData || {};
		logger.debug(`setup(): this.number → ${this.number}`);
        this.viewList = [];

		logger.debug(`setup(): this.scope → ${this.scope}`);
        const i = 0;
        const key = `view-${this.level.toString()}-${this.number.toString()}-${i.toString()}`;
		logger.warn(`setup(): key → ${key}`);
		logger.debug(`setup(): this.operator → ${this.operator}`);

        this.createItemView(i, key, this.itemData.value);
        this.viewKey = key;
		logger.debug(`setup(): this.viewKey → ${this.viewKey}`);
		logger.debug('<<< Exiting setup()');
    }
}
