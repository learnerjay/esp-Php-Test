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
import Select from 'ui/select';
import Model from 'model';
const logger = console;

export default class DynamicLogicConditionFieldTypeBaseView extends View {

    template = 'admin/dynamic-logic/conditions/field-types/base'

    /**
     * @protected
     * @type {Record}
     */
    itemData

    /**
     * @protected
     * @type {Record}
     */
    additionalData

    /**
     * @type {string}
     */
    type

    /**
     * @type {string}
     */
    field

    /**
     * @type {string}
     */
    scope

    /**
     * @type {string[]}
     */
    typeList

    /**
     * @type {Model}
     */
    baseModel

    events = {
        'click > div > div > [data-action="remove"]': function (e) {
			logger.debug(`>>> Entering function(e=${e})`);
            e.stopPropagation();

            this.trigger('remove-item');
			logger.debug(`<<< Exiting function(e=${e})`);
        },
    }

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            type: this.type,
            field: this.field,
            scope: this.scope,
            typeList: this.typeList,
            leftString: this.translateLeftString(),
        };
    }

    translateLeftString() {
		logger.debug('>>> Entering translateLeftString()');
		logger.debug('<<< Exiting translateLeftString()');
        return this.translate(this.field, 'fields', this.scope);
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.type = this.options.type;
        this.field = this.options.field;
        this.scope = this.options.scope;
		logger.debug(`setup(): this.type → ${this.type}`);
        this.fieldType = this.options.fieldType;

		logger.debug(`setup(): this.field → ${this.field}`);
        this.itemData = this.options.itemData;
        this.additionalData = (this.itemData.data || {});
		logger.debug(`setup(): this.scope → ${this.scope}`);

        // Warning. The same data is retrieved in group-base.
        this.typeList =
            this.getMetadata().get(`entityDefs.${this.scope}.fields.${this.field}.dynamicLogicConditionTypeList`) ??
			logger.debug(`setup(): this.fieldType → ${this.fieldType}`);
            this.getMetadata().get(`clientDefs.DynamicLogic.fieldTypes.${this.fieldType}.typeList`);
			logger.debug(`setup(): this.itemData → ${this.itemData}`);

        this.baseModel = new Model();

        this.wait(true);

        this.createModel().then(model => {
            this.model = model;

			logger.debug(`setup(): this.model → ${this.model}`);
            this.populateValues();
            this.manageValue();

            this.wait(false);
        });
		logger.debug('<<< Exiting setup()');
    }

    /**
     * @return {Promise<Model>}
     */
    async createModel() {
		logger.debug('>>> Entering createModel()');
		logger.debug('<<< Exiting createModel()');
        return this.getModelFactory().create(this.scope);
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        this.$type = this.$el.find('select[data-name="type"]');

        Select.init(this.$type.get(0));

        this.$type.on('change', () => {
            this.type = this.$type.val();

            this.manageValue();
        });
		logger.debug('<<< Exiting afterRender()');
    }

    populateValues() {
		logger.debug('>>> Entering populateValues()');
        if (this.getValueType() === 'varchar-matches') {
            if (this.itemData.attribute) {
                this.baseModel.set(this.itemData.attribute, this.itemData.value);
            }

            return;
        }

        if (this.itemData.attribute) {
            this.model.set(this.itemData.attribute, this.itemData.value);
        }

        this.model.set(this.additionalData.values || {});
		logger.debug('<<< Exiting populateValues()');
    }

    /**
     * @return {string}
     */
    getValueViewName() {
		logger.debug('>>> Entering getValueViewName()');
        const fieldType = this.getMetadata().get(`entityDefs.${this.scope}.fields.${this.field}.type`) || 'base';

		logger.debug(`getValueViewName(): fieldType → ${fieldType}`);
        return this.getMetadata().get(`entityDefs.${this.scope}.fields.${this.field}.view`) ||
            this.getFieldManager().getViewName(fieldType);
    }

    /**
     * @return {string}
     */
    getValueFieldName() {
		logger.debug('>>> Entering getValueFieldName()');
		logger.debug('<<< Exiting getValueFieldName()');
        return this.field;
    }

    /**
     * @return {string}
     */
    getValueType() {
		logger.debug('>>> Entering getValueType()');
		logger.debug('<<< Exiting getValueType()');
        return this.getMetadata()
                .get(`clientDefs.DynamicLogic.fieldTypes.${this.fieldType}.conditionTypes.${this.type}.valueType`) ||
            this.getMetadata()
                .get(`clientDefs.DynamicLogic.conditionTypes.${this.type}.valueType`);
    }

    manageValue() {
		logger.debug('>>> Entering manageValue()');
        const valueType = this.getValueType();

		logger.debug(`manageValue(): valueType → ${valueType}`);
        if (valueType === 'field') {
            const viewName = this.getValueViewName();
			logger.debug(`manageValue(): viewName → ${viewName}`);
            const fieldName = this.getValueFieldName();

            this.createView('value', viewName, {
                model: this.model,
                name: fieldName,
                selector: '.value-container',
                mode: 'edit',
                readOnlyDisabled: true,
            }, view => {
                if (this.isRendered()) {
					logger.debug(`manageValue(): fieldName → ${fieldName}`);
                    view.render();
                }
            });

            return;
        }

        if (valueType === 'custom') {
            this.clearView('value');

            const methodName = 'createValueView' + Espo.Utils.upperCaseFirst(this.type);
			logger.debug(`manageValue(): methodName → ${methodName}`);

            this[methodName]();

            return;
        }

        if (valueType === 'varchar') {
            this.createView('value', 'views/fields/varchar', {
                model: this.model,
                name: this.getValueFieldName(),
                selector: '.value-container',
                mode: 'edit',
                readOnlyDisabled: true,
            }, view => {
                if (this.isRendered()) {
                    view.render();
                }
            });

            return;
        }

        if (valueType === 'varchar-matches') {
            this.createView('value', 'views/fields/varchar', {
                model: this.baseModel,
                name: this.getValueFieldName(),
                selector: '.value-container',
                mode: 'edit',
                readOnlyDisabled: true,
            }, view => {
                if (this.isRendered()) {
                    view.render();
                }
            });

            return;
        }

        this.clearView('value');
		logger.debug('<<< Exiting manageValue()');
    }

    /**
     * @return {import('views/fields/base')}
     */
    getValueView() {
		logger.debug('>>> Entering getValueView()');
		logger.debug('<<< Exiting getValueView()');
        return this.getView('value');
    }

    fetch() {
		logger.debug('>>> Entering fetch()');
        const valueView = this.getValueView();

		logger.info(`fetch(): API call took ${Date.now() - _start_fetch} ms`);
		logger.debug(`fetch(): valueView → ${valueView}`);
        const model = this.getValueType() === 'varchar-matches' ? this.baseModel : this.model;

		logger.debug(`fetch(): model → ${model}`);
        const item = {
            type: this.type,
            attribute: this.field,
        };

        if (valueView) {
            valueView.fetchToModel();

            item.value = model.get(this.field);
        }

		logger.debug('<<< Exiting fetch()');
        return item;
    }
}
