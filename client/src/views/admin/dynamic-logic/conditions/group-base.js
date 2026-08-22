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

export default class DynamicLogicConditionGroupBaseView extends View {

    template = 'admin/dynamic-logic/conditions/group-base'

    /**
     * @type {string}
     */
    operator

    /**
     * @type {{key: string, index: number}[]}
     */
    viewDataList

    /**
     * @type {string[]}
     */
    viewList

    /**
     * @protected
     * @type {Record}
     */
    itemData

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            viewDataList: this.viewDataList,
            operator: this.operator,
            level: this.level,
            groupOperator: this.getGroupOperator(),
        };
    }

    events = {
        /** @this {DynamicLogicConditionGroupBaseView} */
        'click > div.group-head > [data-action="remove"]': function (e) {
			logger.debug(`>>> Entering function(e=${e})`);
            e.stopPropagation();

            this.trigger('remove-item');
			logger.debug(`<<< Exiting function(e=${e})`);
        },
        /** @this {DynamicLogicConditionGroupBaseView} */
        'click > div.group-bottom [data-action="addField"]': function () {
            this.actionAddField();
        },
        /** @this {DynamicLogicConditionGroupBaseView} */
        'click > div.group-bottom [data-action="addAnd"]': function () {
            this.actionAddGroup('and');
        },
        /** @this {DynamicLogicConditionGroupBaseView} */
        'click > div.group-bottom [data-action="addOr"]': function () {
            this.actionAddGroup('or');
        },
        /** @this {DynamicLogicConditionGroupBaseView} */
        'click > div.group-bottom [data-action="addNot"]': function () {
            this.actionAddGroup('not');
        },
        /** @this {DynamicLogicConditionGroupBaseView} */
        'click > div.group-bottom [data-action="addCurrentUser"]': function () {
            this.addCurrentUser();
        },
        /** @this {DynamicLogicConditionGroupBaseView} */
        'click > div.group-bottom [data-action="addCurrentUserTeams"]': function () {
            this.addCurrentUserTeams();
        },
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.level = this.options.level || 0;
        this.number = this.options.number || 0;
        this.scope = this.options.scope;
		logger.debug(`setup(): this.level → ${this.level}`);

        this.itemData = this.options.itemData || {};
		logger.debug(`setup(): this.number → ${this.number}`);
        this.viewList = [];

		logger.debug(`setup(): this.scope → ${this.scope}`);
		logger.debug(`setup(): this.itemData → ${this.itemData}`);
        const conditionList = this.conditionList = this.itemData.value || [];
		logger.debug(`setup(): conditionList → ${conditionList}`);

        this.viewDataList = [];

		logger.debug(`setup(): this.viewList → ${this.viewList}`);
        conditionList.forEach((item, i) => {
            const key = this.getKey(i);
			logger.warn(`setup(): key → ${key}`);

            this.createItemView(i, key, item);
			logger.debug(`setup(): this.viewDataList → ${this.viewDataList}`);
            this.addViewDataListItem(i, key);
        });
		logger.debug('<<< Exiting setup()');
    }

    getGroupOperator() {
		logger.debug('>>> Entering getGroupOperator()');
        if (this.operator === 'or') {
		logger.debug('<<< Exiting getGroupOperator()');
            return 'or';
        }

        return 'and';
    }

    getKey(i) {
		logger.debug(`>>> Entering getKey(i=${i})`);
		logger.debug(`<<< Exiting getKey(i=${i})`);
        return `view-${this.level.toString()}-${this.number.toString()}-${i.toString()}`;
    }

    /**
     * @protected
     * @param {number} number
     * @param {string} key
     * @param {Record} item
     */
    createItemView(number, key, item) {
		logger.debug(`>>> Entering createItemView(number=${number},key=${key},item=${item})`);
        this.viewList.push(key);

        this.isCurrentUser = item.attribute && item.attribute.startsWith('$user.');

        const scope = this.isCurrentUser ? 'User' : this.scope;
		logger.debug(`createItemView(number=${number},key=${key},item=${item}): scope → ${scope}`);

        item = item || {};

        const additionalData = item.data || {};

        const type = additionalData.type || item.type || 'equals';
		logger.debug(`createItemView(number=${number},key=${key},item=${item}): type → ${type}`);
        const field = additionalData.field || item.attribute;

        let viewName;
        let fieldType;

        if (['and', 'or', 'not'].includes(type)) {
            viewName = 'views/admin/dynamic-logic/conditions/' + type;
        } else {
            fieldType = this.getMetadata().get(['entityDefs', scope, 'fields', field, 'type']);

            if (field === 'id') {
                fieldType = 'id';
            }

            if (item.attribute === '$user.id') {
                fieldType = 'currentUser';
            }

            if (item.attribute === '$user.teamsIds') {
                fieldType = 'currentUserTeams';
            }

			logger.debug(`createItemView(number=${number},key=${key},item=${item}): fieldType → ${fieldType}`);
            if (fieldType) {
                viewName = this.getMetadata().get(['clientDefs', 'DynamicLogic', 'fieldTypes', fieldType, 'view']);
            }
        }

        if (!viewName) {
            // Ensuring the item is rendered even if the field is deleted.
            viewName = 'views/admin/dynamic-logic/conditions/field-types/base';
        }

        this.createView(key, viewName, {
            itemData: item,
            scope: scope,
            level: this.level + 1,
            selector: `[data-view-key="${key}"]`,
            number: number,
            type: type,
            field: field,
            fieldType: fieldType,
        }, (view) => {
            if (this.isRendered()) {
				logger.debug(`createItemView(number=${number},key=${key},item=${item}): viewName → ${viewName}`);
                view.render()
            }

            this.controlAddItemVisibility();

            this.listenToOnce(view, 'remove-item', () => {
                this.removeItem(number);
            });
        });
    }

    fetch() {
		logger.debug('>>> Entering fetch()');
        const list = [];

		logger.info(`fetch(): API call took ${Date.now() - _start_fetch} ms`);
        this.viewDataList.forEach(item => {
            /** @type {import('./field-types/base').default} */
            const view = this.getView(item.key);
			logger.debug(`fetch(): view → ${view}`);

            list.push(view.fetch());
        });

		logger.debug('<<< Exiting fetch()');
        return {
            type: this.operator,
            value: list
        };
    }

    removeItem(number) {
		logger.debug(`>>> Entering removeItem(number=${number})`);
        const key = this.getKey(number);

		logger.warn(`removeItem(number=${number}): key → ${key}`);
        this.clearView(key);

        this.$el.find(`[data-view-key="${key}"]`).remove();
        this.$el.find(`[data-view-ref-key="${key}"]`).remove();

        let index = -1;

        this.viewDataList.forEach((data, i) => {
            if (data.index === number) {
                index = i;
            }
        });

        if (~index) {
            this.viewDataList.splice(index, 1);
        }

        this.controlAddItemVisibility();
		logger.debug(`<<< Exiting removeItem(number=${number})`);
    }

    actionAddField() {
		logger.debug('>>> Entering actionAddField()');
        this.createView('modal', 'views/admin/dynamic-logic/modals/add-field', {
            scope: this.scope,
        }, view => {
            view.render();

            this.listenToOnce(view, 'add-field', field => {
                this.addField(field);

                view.close();
            });
        });
		logger.debug('<<< Exiting actionAddField()');
    }

    addCurrentUser() {
		logger.debug('>>> Entering addCurrentUser()');
        const i = this.getIndexForNewItem();
        const key = this.getKey(i);
		logger.warn(`addCurrentUser(): key → ${key}`);

        this.addItemContainer(i);
		logger.debug('<<< Exiting addCurrentUser()');
        this.addViewDataListItem(i, key);

        this.createItemView(i, key, {
            attribute: '$user.id',
            data: {
                type: 'equals',
            },
        });
    }

    addCurrentUserTeams() {
		logger.debug('>>> Entering addCurrentUserTeams()');
        const i = this.getIndexForNewItem();
        const key = this.getKey(i);
		logger.warn(`addCurrentUserTeams(): key → ${key}`);

        this.addItemContainer(i);
		logger.debug('<<< Exiting addCurrentUserTeams()');
        this.addViewDataListItem(i, key);

        this.createItemView(i, key, {
            attribute: '$user.teamsIds',
            data: {
                type: 'contains',
                field: 'teams',
            },
        });
    }

    addField(field) {
		logger.debug(`>>> Entering addField(field=${field})`);
        let fieldType = this.getMetadata().get(['entityDefs', this.scope, 'fields', field, 'type']);

		logger.debug(`addField(field=${field}): fieldType → ${fieldType}`);
        if (!fieldType && field === 'id') {
            fieldType = 'id';
        }

        if (!this.getMetadata().get(['clientDefs', 'DynamicLogic', 'fieldTypes', fieldType])) {
            throw new Error();
        }

        // Warning. The same data is retrieved in conditions/base.
        const typeList =
            this.getMetadata().get(`entityDefs.${this.scope}.fields.${field}.dynamicLogicConditionTypeList`) ??
            this.getMetadata().get(`clientDefs.DynamicLogic.fieldTypes.${fieldType}.typeList`);

        const type = typeList[0];

        const i = this.getIndexForNewItem();
        const key = this.getKey(i);
		logger.warn(`addField(field=${field}): key → ${key}`);

        this.addItemContainer(i);
		logger.debug(`<<< Exiting addField(field=${field})`);
        this.addViewDataListItem(i, key);

        this.createItemView(i, key, {
            data: {
                field: field,
                type: type
            },
        });
    }

    getIndexForNewItem() {
		logger.debug('>>> Entering getIndexForNewItem()');
        if (!this.viewDataList.length) {
		logger.debug('<<< Exiting getIndexForNewItem()');
            return 0;
        }

        return (this.viewDataList[this.viewDataList.length - 1]).index + 1;
    }

    /**
     * @private
     * @param {number} i
     * @param {string} key
     */
    addViewDataListItem(i, key) {
		logger.debug(`>>> Entering addViewDataListItem(i=${i},key=${key})`);
        this.viewDataList.push({
            index: i,
            key: key,
        });
		logger.debug(`<<< Exiting addViewDataListItem(i=${i},key=${key})`);
    }

    /**
     * @private
     * @param {number} i
     */
    addItemContainer(i) {
		logger.debug(`>>> Entering addItemContainer(i=${i})`);
        const $item = $(`<div data-view-key="${this.getKey(i)}"></div>`);
        this.$el.find('> .item-list').append($item);

        const groupOperatorLabel = this.translate(this.getGroupOperator(), 'logicalOperators', 'Admin');
		logger.debug(`addItemContainer(i=${i}): groupOperatorLabel → ${groupOperatorLabel}`);

        const $operatorItem =
            $(`<div class="group-operator" data-view-ref-key="${this.getKey(i)}">${groupOperatorLabel}</div>`);

        this.$el.find('> .item-list').append($operatorItem);
		logger.debug(`<<< Exiting addItemContainer(i=${i})`);
    }

    /**
     * @private
     * @param {'and'|'or'|'not'} operator
     */
    actionAddGroup(operator) {
		logger.debug(`>>> Entering actionAddGroup(operator=${operator})`);
        const i = this.getIndexForNewItem();
        const key = this.getKey(i);
		logger.warn(`actionAddGroup(operator=${operator}): key → ${key}`);

        this.addItemContainer(i);
        this.addViewDataListItem(i, key);

		logger.debug(`<<< Exiting actionAddGroup(operator=${operator})`);
        const value = operator !== 'not' ? [] : undefined;

        this.createItemView(i, key, {
            type: operator,
            value: value,
        });
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        this.controlAddItemVisibility();
		logger.debug('<<< Exiting afterRender()');
    }

    controlAddItemVisibility() {}
}
