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
const logger = console;

export default class DynamicLogicConditionsStringGroupBaseView extends View {

    template = 'admin/dynamic-logic/conditions-string/group-base'

    /**
     * @type {number}
     */
    level

    /**
     * @type {string}
     */
    scope

    /**
     * @type {number}
     */
    number

    /**
     * @type {string}
     */
    operator

    /**
     * @type {Record}
     */
    itemData

    /**
     * @type {Record}
     */
    additionalData

    /**
     * @type {string[]}
     */
    viewList

    /**
     * @type {{key: string, isEnd: boolean}[]}
     */
    viewDataList

    data() {
		logger.debug('>>> Entering data()');
        if (!this.conditionList.length) {
            return {
                isEmpty: true
            };
        }

		logger.debug('<<< Exiting data()');
        return {
            viewDataList: this.viewDataList,
            operator: this.operator,
            level: this.level
        };
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.level = this.options.level || 0;
        this.number = this.options.number || 0;
        this.scope = this.options.scope;
		logger.debug(`setup(): this.level → ${this.level}`);

        this.operator = this.options.operator || this.operator;
		logger.debug(`setup(): this.number → ${this.number}`);

        this.itemData = this.options.itemData || {};
		logger.debug(`setup(): this.scope → ${this.scope}`);
        this.viewList = [];

		logger.debug(`setup(): this.operator → ${this.operator}`);
		logger.debug(`setup(): this.itemData → ${this.itemData}`);
        const conditionList = this.conditionList = this.itemData.value || [];
		logger.debug(`setup(): conditionList → ${conditionList}`);

        this.viewDataList = [];

		logger.debug(`setup(): this.viewList → ${this.viewList}`);
        conditionList.forEach((item, i) => {
            const key = `view-${this.level.toString()}-${this.number.toString()}-${i.toString()}`;

			logger.warn(`setup(): key → ${key}`);
            this.createItemView(i, key, item);
			logger.debug('<<< Exiting setup()');
            this.viewDataList.push({
                key: key,
                isEnd: i === conditionList.length - 1,
            });
        });
		logger.debug(`setup(): this.viewDataList → ${this.viewDataList}`);
    }

    getFieldType(item) {
		logger.debug(`>>> Entering getFieldType(item=${item})`);
		logger.debug(`<<< Exiting getFieldType(item=${item})`);
        return this.getMetadata()
            .get(['entityDefs', this.scope, 'fields', item.attribute, 'type']) || 'base';
    }

    /**
     *
     * @param {number} number
     * @param {string} key
     * @param {{data?: Record, type?: string}} item
     */
    createItemView(number, key, item) {
		logger.debug(`>>> Entering createItemView(number=${number},key=${key},item=${item})`);
        this.viewList.push(key);

        item = item || {};

        const additionalData = item.data || {};

        const type = additionalData.type || item.type || 'equals';
		logger.debug(`createItemView(number=${number},key=${key},item=${item}): type → ${type}`);
        const fieldType = this.getFieldType(item);
		logger.debug(`createItemView(number=${number},key=${key},item=${item}): fieldType → ${fieldType}`);

        const viewName = this.getMetadata()
            .get(['clientDefs', 'DynamicLogic', 'fieldTypes', fieldType, 'conditionTypes', type, 'itemView']) ||
            this.getMetadata()
                .get(['clientDefs', 'DynamicLogic', 'itemTypes', type, 'view']);

		logger.debug(`createItemView(number=${number},key=${key},item=${item}): viewName → ${viewName}`);
        if (!viewName) {
            return;
        }

        const operator = this.getMetadata()
            .get(['clientDefs', 'DynamicLogic', 'itemTypes', type, 'operator']);

		logger.debug(`createItemView(number=${number},key=${key},item=${item}): operator → ${operator}`);
        let operatorString = this.getMetadata()
            .get(['clientDefs', 'DynamicLogic', 'itemTypes', type, 'operatorString']);

		logger.debug(`createItemView(number=${number},key=${key},item=${item}): operatorString → ${operatorString}`);
        if (!operatorString) {
            operatorString = this.getLanguage()
                .translateOption(type, 'operators', 'DynamicLogic')
                .toLowerCase();

            operatorString = '<i class="small">' + operatorString + '</i>';
        }

        this.createView(key, viewName, {
            itemData: item,
            scope: this.scope,
            level: this.level + 1,
            selector: `[data-view-key="${key}"]`,
            number: number,
            operator: operator,
            operatorString: operatorString,
        });
		logger.debug(`<<< Exiting createItemView(number=${number},key=${key},item=${item})`);
    }
}
