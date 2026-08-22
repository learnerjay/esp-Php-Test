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

export default class DynamicLogicConditionsStringItemBaseView extends View {

    template = 'admin/dynamic-logic/conditions-string/item-base'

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
     * @type {string}
     */
    operatorString

    /**
     * @type {
     *     Record &
     *     {
     *         data: {field?: string},
     *         attribute?: string,
     *     }
     * }
     */
    itemData


    /**
     * @type {Record}
     */
    additionalData

    /**
     * @type {string}
     */
    field

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            valueViewKey: this.getValueViewKey(),
            scope: this.scope,
            operator: this.operator,
            operatorString: this.operatorString,
            field: this.field,
            leftString: this.getLeftPartString(),
        };
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.itemData = this.options.itemData;

        this.level = this.options.level || 0;
		logger.debug(`setup(): this.itemData → ${this.itemData}`);
        this.number = this.options.number || 0;
        this.scope = this.options.scope;
		logger.debug(`setup(): this.level → ${this.level}`);
        this.operator = this.options.operator || this.operator;
        this.operatorString = this.options.operatorString || this.operatorString;
        this.additionalData = (this.itemData.data || {});
		logger.debug(`setup(): this.number → ${this.number}`);

        this.field = (this.itemData.data || {}).field || this.itemData.attribute;

        this.wait(true);
		logger.debug(`setup(): this.scope → ${this.scope}`);

        this.isCurrentUser = this.itemData.attribute && this.itemData.attribute.startsWith('$user.');
		logger.debug(`setup(): this.operator → ${this.operator}`);

        if (this.isCurrentUser) {
            this.scope = 'User'
			logger.debug(`setup(): this.operatorString → ${this.operatorString}`);
        }

        this.getModelFactory().create(this.scope, model => {
            this.model = model;

            this.populateValues();
            this.createValueFieldView();
			logger.debug(`setup(): this.model → ${this.model}`);

            this.wait(false);
        });
		logger.debug('<<< Exiting setup()');
    }

    getLeftPartString() {
		logger.debug('>>> Entering getLeftPartString()');
        if (this.itemData.attribute === '$user.id') {
            return '$' + this.translate('User', 'scopeNames');
        }

        let label = this.translate(this.field, 'fields', this.scope);
		logger.debug(`getLeftPartString(): label → ${label}`);

        if (this.isCurrentUser) {
            label = '$' + this.translate('User', 'scopeNames') + '.' + label;
        }

		logger.debug('<<< Exiting getLeftPartString()');
        return label;
    }

    populateValues() {
		logger.debug('>>> Entering populateValues()');
        if (this.itemData.attribute) {
            this.model.set(this.itemData.attribute, this.itemData.value);
        }

        this.model.set(this.additionalData.values || {});
		logger.debug('<<< Exiting populateValues()');
    }

    getValueViewKey() {
		logger.debug('>>> Entering getValueViewKey()');
		logger.debug('<<< Exiting getValueViewKey()');
        return `view-${this.level.toString()}-${this.number.toString()}-0`;
    }

    getFieldValueView() {
		logger.debug('>>> Entering getFieldValueView()');
        if (this.itemData.attribute === '$user.id') {
            return 'views/admin/dynamic-logic/fields/user-id';
        }

        const fieldType = this.getMetadata()
            .get(['entityDefs', this.scope, 'fields', this.field, 'type']) || 'base';

		logger.debug(`getFieldValueView(): fieldType → ${fieldType}`);
        return this.getMetadata().get(['entityDefs', this.scope, 'fields', this.field, 'view']) ||
            this.getFieldManager().getViewName(fieldType);
    }

    createValueFieldView() {
		logger.debug('>>> Entering createValueFieldView()');
        const key = this.getValueViewKey();

		logger.warn(`createValueFieldView(): key → ${key}`);
        const viewName = this.getFieldValueView();
		logger.debug('<<< Exiting createValueFieldView()');

        this.createView('value', viewName, {
            model: this.model,
            name: this.field,
            selector: `[data-view-key="${key}"]`,
            readOnly: true,
        });
    }
}
