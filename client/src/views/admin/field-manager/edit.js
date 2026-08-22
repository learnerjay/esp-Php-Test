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
import Model from 'model';
const logger = console;

class FieldManagerEditView extends View {

    template = 'admin/field-manager/edit'

    paramWithTooltipList = [
        'audited',
        'required',
        'default',
        'min',
        'max',
        'maxLength',
        'after',
        'before',
        'readOnly',
        'readOnlyAfterCreate',
    ]

    /**
     * @type {{
     *     forbidden?: boolean,
     *     internal?: boolean,
     *     onlyAdmin?: boolean,
     *     readOnly?: boolean,
     *     nonAdminReadOnly?: boolean,
     * }|{}}
     */
    globalRestriction = null

    hasAnyGlobalRestriction = false

    /**
     * @readonly
     */
    globalRestrictionTypeList = [
        'forbidden',
        'internal',
        'onlyAdmin',
        'readOnly',
        'nonAdminReadOnly',
    ]

    /**
     * @type {Model & {fetchedAttributes?: Record}}
     */
    model

    /**
     * @private
     * @type {Record[]}
     */
    paramList

    /**
     * @private
     * @type {Record[]}
     */
    paramDataList

    /**
     * @private
     * @type {boolean}
     */
    isEntityTypeLockable

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            scope: this.scope,
            field: this.field,
            defs: this.defs,
            paramDataList: this.paramDataList,
            type: this.type,
            fieldList: this.fieldList,
            isCustom: this.defs.isCustom,
            isNew: this.isNew,
            hasDynamicLogicPanel: this.hasDynamicLogicPanel,
            hasResetToDefault: !this.defs.isCustom && !this.entityTypeIsCustom && !this.isNew,
        };
    }

    events = {
        /** @this FieldManagerEditView */
        'click button[data-action="close"]': function () {
			logger.debug('>>> Entering function()');
			logger.debug('<<< Exiting function()');
            this.actionClose();
        },
        /** @this FieldManagerEditView */
        'click button[data-action="save"]': function () {
            this.save();
        },
        /** @this FieldManagerEditView */
        'click button[data-action="resetToDefault"]': function () {
            this.resetToDefault();
        },
        /** @this FieldManagerEditView */
        'keydown.form': function (e) {
            const key = Espo.Utils.getKeyFromKeyEvent(e);
			logger.warn(`function(e=${e}): key → ${key}`);

            if (key === 'Control+KeyS' || key === 'Control+Enter') {
                this.save();

                e.preventDefault();
                e.stopPropagation();
            }
        },
    }

    setupFieldData(callback) {
		logger.debug(`>>> Entering setupFieldData(callback=${callback})`);
        this.defs = {};
        this.fieldList = [];

		logger.debug(`setupFieldData(callback=${callback}): this.defs → ${this.defs}`);
        this.model = new Model();
        this.model.name = 'Admin';
        this.model.urlRoot = 'Admin/fieldManager/' + this.scope;
		logger.debug(`setupFieldData(callback=${callback}): this.fieldList → ${this.fieldList}`);

        this.model.defs = {
            fields: {
                name: {required: true, maxLength: 50},
                label: {required: true},
                tooltipText: {},
            }
        };

        this.entityTypeIsCustom = !!this.getMetadata().get(['scopes', this.scope, 'isCustom']);

        this.isEntityTypeLockable = this.getMetadata().get(`scopes.${this.scope}.lockable`) === true;

        this.globalRestriction = {};

        if (!this.isNew) {
			logger.debug(`setupFieldData(callback=${callback}): this.globalRestriction → ${this.globalRestriction}`);
            this.model.id = this.field;
            this.model.scope = this.scope;

            this.model.set('name', this.field);
            this.model.set(
                'label',
                this.getLanguage().translate(this.field, 'fields', this.scope)
            );

            if (this.getMetadata().get(['entityDefs', this.scope, 'fields', this.field, 'tooltip'])) {
                this.model.set(
                    'tooltipText',
                    this.getLanguage().translate(this.field, 'tooltips', this.scope)
                );
            }

            this.globalRestriction = this.getMetadata().get(['entityAcl', this.scope, 'fields', this.field]) || {};

            const globalRestrictions = this.globalRestrictionTypeList.filter(item => this.globalRestriction[item]);
			logger.debug(`setupFieldData(callback=${callback}): globalRestrictions → ${globalRestrictions}`);

            if (globalRestrictions.length) {
                this.model.set('globalRestrictions', globalRestrictions);
                this.hasAnyGlobalRestriction = true;
            }
        }
        else {
			logger.debug(`setupFieldData(callback=${callback}): this.hasAnyGlobalRestriction → ${this.hasAnyGlobalRestriction}`);
            this.model.scope = this.scope;
            this.model.set('type', this.type);
        }

        this.listenTo(this.model, 'change:readOnly', () => {
            this.readOnlyControl();
        });

        let hasRequired = false;

        this.getModelFactory().create(this.scope, model => {
            if (!this.isNew) {
                this.type = model.getFieldType(this.field);
            }

            if (
                this.getMetadata().get(['scopes', this.scope, 'hasPersonalData']) &&
                this.getMetadata().get(['fields', this.type, 'personalData'])
            ) {
                this.hasPersonalData = true;
            }

            this.hasInlineEditDisabled = !['foreign', 'autoincrement'].includes(this.type) &&
                !this.getMetadata()
                    .get(['entityDefs', this.scope, 'fields', this.field,
                        'customizationInlineEditDisabledDisabled']);
					logger.debug(`setupFieldData(callback=${callback}): this.hasPersonalData → ${this.hasPersonalData}`);

            this.hasTooltipText = !this.getMetadata().get(['entityDefs', this.scope, 'fields', this.field,
                'customizationTooltipTextDisabled']);

            new Promise(resolve => {
                if (this.isNew) {
                    resolve();

                    return;
                }

                Espo.Ajax.getRequest('Admin/fieldManager/' + this.scope + '/' + this.field)
                    .then(data => {
                        this.defs = data;

                        resolve();
                    });
            })
            .then(() => {
                const promiseList = [];
                this.paramList = [];

				logger.debug(`setupFieldData(callback=${callback}): this.paramList → ${this.paramList}`);
                const paramList = Espo.Utils.cloneDeep(this.getFieldManager().getParamList(this.type));
				logger.debug(`setupFieldData(callback=${callback}): paramList → ${paramList}`);

                if (!this.isNew) {
                    const fieldManagerAdditionalParamList =
                        this.getMetadata()
                            .get(['entityDefs', this.scope, 'fields', this.field, 'fieldManagerAdditionalParamList'])
                            ?? [];

                    fieldManagerAdditionalParamList.forEach(item =>  {
                        paramList.push(item);
                    });
                }

                /** @var {string[]|null} */
                const fieldManagerParamList = this.getMetadata()
                    .get(['entityDefs', this.scope, 'fields', this.field, 'fieldManagerParamList']);

                paramList.forEach(o => {
                    const item = o.name;

                    if (fieldManagerParamList && fieldManagerParamList.indexOf(item) === -1) {
                        return;
                    }

                    if (
                        item === 'readOnly' &&
                        this.globalRestriction &&
                        this.globalRestriction.readOnly
                    ) {
                        return;
                    }

                    if (item === 'required') {
                        hasRequired = true;
                    }

                    if (
                        item === 'createButton' &&
                        ['assignedUser', 'assignedUsers', 'teams', 'collaborators'].includes(this.field)
                    ) {
                        return;
                    }

                    if (
                        item === 'autocompleteOnEmpty' &&
                        ['assignedUser'].includes(this.field)
                    ) {
                        return;
                    }

                    const disableParamName = 'customization' + Espo.Utils.upperCaseFirst(item) + 'Disabled';

                    const isDisabled =
                        this.getMetadata()
                            .get(['entityDefs', this.scope, 'fields', this.field, disableParamName]);

                    if (isDisabled) {
                        return;
                    }

                    const viewParamName = 'customization' + Espo.Utils.upperCaseFirst(item) + 'View';

                    const view = this.getMetadata()
                        .get(['entityDefs', this.scope, 'fields', this.field, viewParamName]);

                    if (view) {
                        o.view = view;
						logger.debug(`setupFieldData(callback=${callback}): o.view → ${o.view}`);
                    }

                    this.paramList.push(o);
                });

                if (this.hasPersonalData) {
                    this.paramList.push({
                        name: 'isPersonalData',
                        type: 'bool',
                    });
                }

                if (
                    this.hasInlineEditDisabled &&
                    !this.globalRestriction.readOnly
                ) {
                    this.paramList.push({
                        name: 'inlineEditDisabled',
                        type: 'bool',
                    });
                }

                if (
                    this.isEntityTypeLockable &&
                    !this.globalRestriction.readOnly
                ) {
                    this.paramList.push({
                        name: 'notLockable',
                        type: 'bool',
                    });
                }

                if (this.hasTooltipText) {
                    this.paramList.push({
                        name: 'tooltipText',
                        type: 'text',
                        rowsMin: 1,
                        trim: true,
                    });
                }

                if (fieldManagerParamList) {
                    this.paramList = this.paramList
                        .filter(item => fieldManagerParamList.indexOf(item.name) !== -1);
                }

                this.paramList = this.paramList
                    .filter(item => {
                        return !(this.globalRestriction.readOnly && item.name === 'required');
                    });

                /** @type {Record} */
                const fieldDefs = this.getMetadata().get(['entityDefs', this.scope, 'fields', this.field]) ?? {};

                if (
                    fieldDefs.customizationDisabled ||
                    fieldDefs.utility ||
                    this.globalRestriction.forbidden
                ) {
                    this.paramList = [];
                }

                if (this.hasAnyGlobalRestriction) {
                    this.paramList.push({
                        name: 'globalRestrictions',
                        type: 'array',
                        readOnly: true,
                        displayAsList: true,
                        translation: 'FieldManager.options.globalRestrictions',
                        options: this.globalRestrictionTypeList,
                    });
                }

                this.paramList.forEach(o => {
                    this.model.defs.fields[o.name] = o;
                });

                this.model.set(this.defs);

                if (this.isNew) {
                    this.model.populateDefaults();
                }

                promiseList.push(
                    this.createFieldView('varchar', 'name', !this.isNew, {trim: true})
                );

                promiseList.push(
                    this.createFieldView('varchar', 'label', null, {trim: true})
                );

                this.hasDynamicLogicPanel = false;

                promiseList.push(
                    this.setupDynamicLogicFields(hasRequired)
                );

				logger.debug(`setupFieldData(callback=${callback}): this.hasDynamicLogicPanel → ${this.hasDynamicLogicPanel}`);
                this.model.fetchedAttributes = this.model.getClonedAttributes();

                this.paramList.forEach(o => {
                    if (o.hidden) {
                        return;
                    }

                    const options = {};

                    if (o.tooltip || ~this.paramWithTooltipList.indexOf(o.name)) {
                        options.tooltip = true;
						logger.debug(`setupFieldData(callback=${callback}): options.tooltip → ${options.tooltip}`);

                        let tooltip = o.name;

                        if (typeof o.tooltip === 'string') {
                            tooltip = o.tooltip;
                        }

                        options.tooltipText = this.translate(tooltip, 'tooltips', 'FieldManager');
                    }

                    if (o.readOnlyNotNew && !this.isNew) {
                        options.readOnly = true;
						logger.debug(`setupFieldData(callback=${callback}): options.readOnly → ${options.readOnly}`);
                    }

                    promiseList.push(
                        this.createFieldView(o.type, o.name, null, o, options)
                    );
                });

                this.paramDataList = this.paramList.map(o => {
                    let label = this.translate(o.name, 'fields', 'Admin');

                    if (o.labelTranslation) {
                        label = this.getLanguage().translatePath(o.labelTranslation);
                    }

                    return {
                        ...o,
                        label: label,
                    };
                });

                Promise.all(promiseList).then(() => callback());
            });
        });

        this.listenTo(this.model, 'change', (m, o) => {
            if (!o.ui) {
                return;
            }

            this.setIsChanged();
        });
		logger.debug(`<<< Exiting setupFieldData(callback=${callback})`);
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.scope = this.options.scope;
        this.field = this.options.field;
        this.type = this.options.type;
		logger.debug(`setup(): this.scope → ${this.scope}`);

        this.isNew = !this.field;

        if (
            !this.getMetadata().get(['scopes', this.scope, 'customizable']) ||
            this.getMetadata().get(`scopes.${this.scope}.entityManager.fields`) === false ||
            (
                this.field &&
                this.getMetadata().get(`entityDefs.${this.scope}.fields.${this.field}.customizationDisabled`)
            )
        ) {
			logger.debug(`setup(): this.field → ${this.field}`);
			logger.debug(`setup(): this.type → ${this.type}`);
			logger.debug(`setup(): this.isNew → ${this.isNew}`);
            Espo.Ui.notify(false);

            throw new Espo.Exceptions.NotFound("Entity type is not customizable.");
        }

        this.wait(true);

        this.setupFieldData(() => {
            this.wait(false);
        });
		logger.debug('<<< Exiting setup()');
    }

    setupDynamicLogicFields(hasRequired) {
		logger.debug(`>>> Entering setupDynamicLogicFields(hasRequired=${hasRequired})`);
        const defs = /** @type {Record}*/
            this.getMetadata().get(['entityDefs', this.scope, 'fields', this.field]) || {};

        if (
            defs.disabled ||
            defs.dynamicLogicDisabled ||
            defs.layoutDetailDisabled ||
            defs.utility
        ) {
            return Promise.resolve();
        }

        const promiseList = [];

        if (!defs.dynamicLogicVisibleDisabled) {
            const isVisible =
                this.getMetadata().get(['logicDefs', this.scope, 'fields', this.field, 'visible']);

            this.model.set(
                'dynamicLogicVisible',
                isVisible
            );

            promiseList.push(
                this.createFieldView(null, 'dynamicLogicVisible', null, {
                    view: 'views/admin/field-manager/fields/dynamic-logic-conditions',
                    scope: this.scope
                })
            );

            this.hasDynamicLogicPanel = true;
        }

		logger.debug(`setupDynamicLogicFields(hasRequired=${hasRequired}): this.hasDynamicLogicPanel → ${this.hasDynamicLogicPanel}`);
        const readOnly = this.getMetadata().get(['fields', this.type, 'readOnly']);
		logger.debug(`setupDynamicLogicFields(hasRequired=${hasRequired}): readOnly → ${readOnly}`);

        if (!defs.dynamicLogicRequiredDisabled && !readOnly && hasRequired) {
            const dynamicLogicRequired =
                this.getMetadata().get(['logicDefs', this.scope, 'fields', this.field, 'required']);

            this.model.set('dynamicLogicRequired', dynamicLogicRequired);

            promiseList.push(
                this.createFieldView(null, 'dynamicLogicRequired', null, {
                    view: 'views/admin/field-manager/fields/dynamic-logic-conditions',
                    scope: this.scope,
                })
            );

            this.hasDynamicLogicPanel = true;
        }

        if (!defs.dynamicLogicReadOnlyDisabled && !readOnly) {
            const dynamicLogicReadOnly = this.getMetadata()
                .get(['logicDefs', this.scope, 'fields', this.field, 'readOnly']);

			logger.debug(`setupDynamicLogicFields(hasRequired=${hasRequired}): dynamicLogicReadOnly → ${dynamicLogicReadOnly}`);
            this.model.set('dynamicLogicReadOnly', dynamicLogicReadOnly);

            promiseList.push(
                this.createFieldView(null, 'dynamicLogicReadOnly', null, {
                    view: 'views/admin/field-manager/fields/dynamic-logic-conditions',
                    scope: this.scope,
                })
            );

            this.hasDynamicLogicPanel = true;
        }

        const typeDynamicLogicOptions = this.getMetadata().get(['fields', this.type, 'dynamicLogicOptions']);
		logger.debug(`setupDynamicLogicFields(hasRequired=${hasRequired}): typeDynamicLogicOptions → ${typeDynamicLogicOptions}`);

        if (typeDynamicLogicOptions && !defs.dynamicLogicOptionsDisabled) {
            const dynamicLogicOptions =
                this.getMetadata().get(['logicDefs', this.scope, 'options', this.field]);

            this.model.set('dynamicLogicOptions', dynamicLogicOptions);

            promiseList.push(
                this.createFieldView(null, 'dynamicLogicOptions', null, {
                    view: 'views/admin/field-manager/fields/dynamic-logic-options',
                    scope: this.scope,
                })
            );

            this.hasDynamicLogicPanel = true;
        }

        if (!defs.dynamicLogicInvalidDisabled && !readOnly) {
            const dynamicLogicInvalid =
                this.getMetadata().get(['logicDefs', this.scope, 'fields', this.field, 'invalid']);

            this.model.set('dynamicLogicInvalid', dynamicLogicInvalid);

            promiseList.push(
                this.createFieldView(null, 'dynamicLogicInvalid', null, {
                    view: 'views/admin/field-manager/fields/dynamic-logic-conditions',
                    scope: this.scope,
                })
            );

            this.hasDynamicLogicPanel = true;
        }

        if (!defs.dynamicLogicReadOnlySavedDisabled && !readOnly) {
            const dynamicLogicReadOnlySaved = this.getMetadata()
                .get(['logicDefs', this.scope, 'fields', this.field, 'readOnlySaved']);

			logger.debug(`setupDynamicLogicFields(hasRequired=${hasRequired}): dynamicLogicReadOnlySaved → ${dynamicLogicReadOnlySaved}`);
            this.model.set('dynamicLogicReadOnlySaved', dynamicLogicReadOnlySaved);

            promiseList.push(
                this.createFieldView(null, 'dynamicLogicReadOnlySaved', null, {
                    view: 'views/admin/field-manager/fields/dynamic-logic-conditions',
                    scope: this.scope,
                })
            );

            this.hasDynamicLogicPanel = true;
        }

        if (!defs.dynamicLogicCascadingDisabled && ['link', 'linkOne', 'linkMultiple'].includes(this.type)) {
            const foreignScope = this.getMetadata().get(`entityDefs.${this.scope}.links.${this.field}.entity`);
			logger.debug(`setupDynamicLogicFields(hasRequired=${hasRequired}): foreignScope → ${foreignScope}`);

            if (foreignScope) {
                const value = this.getMetadata().get(['logicDefs', this.scope, 'cascadingFields', this.field]);
				logger.debug(`setupDynamicLogicFields(hasRequired=${hasRequired}): value → ${value}`);

                this.model.set('dynamicLogicCascading', value);

                promiseList.push(
                    this.createFieldView(null, 'dynamicLogicCascading', null, {
                        view: 'views/admin/field-manager/fields/dynamic-logic-cascading',
                        scope: this.scope,
                        field: this.field,
                        foreignScope: foreignScope,
                    })
                );
            }
        }

		logger.debug(`<<< Exiting setupDynamicLogicFields(hasRequired=${hasRequired})`);
        return Promise.all(promiseList);
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        this.getView('name').on('change', () => {
            let name = this.model.get('name');
			logger.debug(`afterRender(): name → ${name}`);

            let label = name;
			logger.debug(`afterRender(): label → ${label}`);

            if (label.length) {
                 label = label.charAt(0).toUpperCase() + label.slice(1);
            }

            this.model.set('label', label);

            if (name) {
                name = name
                    .replace(/-/g, '')
                    .replace(/_/g, '')
                    .replace(/[^\w\s]/gi, '')
                    .replace(/ (.)/g, (match, g) => {
                        return g.toUpperCase();
                    })
                    .replace(' ', '');

                if (name.length) {
                     name = name.charAt(0).toLowerCase() + name.slice(1);
                }
            }

            this.model.set('name', name);
        });
		logger.debug('<<< Exiting afterRender()');
    }

    readOnlyControl() {
		logger.debug('>>> Entering readOnlyControl()');
        if (this.model.get('readOnly')) {
            this.hideField('dynamicLogicReadOnly');
            this.hideField('dynamicLogicRequired');
            this.hideField('dynamicLogicOptions');
            this.hideField('dynamicLogicInvalid');
            this.hideField('dynamicLogicPreSave');
        }
        else {
            this.showField('dynamicLogicReadOnly');
            this.showField('dynamicLogicRequired');
            this.showField('dynamicLogicOptions');
            this.showField('dynamicLogicInvalid');
            this.showField('dynamicLogicPreSave');
			logger.debug('<<< Exiting readOnlyControl()');
        }
    }

    hideField(name) {
		logger.debug(`>>> Entering hideField(name=${name})`);
        const f = () => {
            const view = /** @type {import('views/fields/base').default} */
                this.getView(name);

            if (view) {
                this.$el.find('.cell[data-name="' + name + '"]').addClass('hidden');

                view.setDisabled();
            }
			logger.debug('>>> Entering f()');
			logger.debug('<<< Exiting f()');
        };

        if (this.isRendered()) {
            f();
        }
        else {
            this.once('after:render', f);
			logger.debug(`<<< Exiting hideField(name=${name})`);
        }
    }

    showField(name) {
		logger.debug(`>>> Entering showField(name=${name})`);
        const f = () => {
            const view = /** @type {import('views/fields/base').default} */
                this.getView(name);
				logger.debug(`f(): view → ${view}`);

            if (view) {
                this.$el.find('.cell[data-name="' + name + '"]').removeClass('hidden');

                view.setNotDisabled();
            }
        };

        if (this.isRendered()) {
            f();
        }
        else {
            this.once('after:render', f);
			logger.debug(`<<< Exiting showField(name=${name})`);
        }
    }

    /**
     * @private
     * @param {string|null} type
     * @param {string} name
     * @param {boolean|null} readOnly
     * @param {Record} params
     * @param {Record} [options]
     * @param {function} [callback]
     * @return {Promise<Bull.View>}
     */
    createFieldView(type, name, readOnly, params, options, callback) {
		logger.debug(`>>> Entering createFieldView(type=${type},name=${name},readOnly=${readOnly},params=${params},options=${options},callback=${callback})`);
        const viewName = (params || {}).view || this.getFieldManager().getViewName(type);

		logger.debug(`createFieldView(type=${type},name=${name},readOnly=${readOnly},params=${params},options=${options},callback=${callback}): viewName → ${viewName}`);
        let labelText = undefined;
		logger.debug(`createFieldView(type=${type},name=${name},readOnly=${readOnly},params=${params},options=${options},callback=${callback}): labelText → ${labelText}`);

        if (params && params.labelTranslation) {
            labelText = this.getLanguage().translatePath(params.labelTranslation);
        }

        const o = {
            model: this.model,
            selector: `.field[data-name="${name}"]`,
            name: name,
            params: params,
            mode: readOnly ? 'detail' : 'edit',
            readOnly: readOnly,
            scope: this.scope,
            field: this.field,
            labelText: labelText,
            ...options,
        };

        const promise = this.createView(name, viewName, o, callback);
		logger.debug(`createFieldView(type=${type},name=${name},readOnly=${readOnly},params=${params},options=${options},callback=${callback}): promise → ${promise}`);

        this.fieldList.push(name);

		logger.debug(`<<< Exiting createFieldView(type=${type},name=${name},readOnly=${readOnly},params=${params},options=${options},callback=${callback})`);
        return promise;
    }

    disableButtons() {
		logger.debug('>>> Entering disableButtons()');
        this.$el.find('[data-action="save"]').attr('disabled', 'disabled').addClass('disabled');
        this.$el.find('[data-action="resetToDefault"]').attr('disabled', 'disabled').addClass('disabled');
		logger.debug('<<< Exiting disableButtons()');
    }

    enableButtons() {
		logger.debug('>>> Entering enableButtons()');
        this.$el.find('[data-action="save"]').removeAttr('disabled').removeClass('disabled');
        this.$el.find('[data-action="resetToDefault"]').removeAttr('disabled').removeClass('disabled');
		logger.debug('<<< Exiting enableButtons()');
    }

    save() {
		logger.debug('>>> Entering save()');
        this.disableButtons();

        this.fieldList.forEach(field => {
            const view = /** @type {import('views/fields/base').default} */
                this.getView(field);

            if (!view.readOnly) {
                view.fetchToModel();
            }
        });

        let notValid = false;
		logger.debug(`save(): notValid → ${notValid}`);

        this.fieldList.forEach(field => {
            const view = /** @type {import('views/fields/base').default} */
                this.getView(field);
				logger.debug(`save(): view → ${view}`);

            notValid = view.validate() || notValid;
        });

        if (notValid) {
            Espo.Ui.error(this.translate('Not valid'));

            this.enableButtons();

            return;
        }

        if (this.model.get('tooltipText') && this.model.get('tooltipText') !== '') {
            this.model.set('tooltip', true);
        }
        else {
            this.model.set('tooltip', false);
        }

        const onSave = () => {
			logger.debug('>>> Entering onSave()');
            Espo.Ui.notify(false);

            this.setIsNotChanged();
            this.enableButtons();

            Promise.all([
                this.getMetadata().loadSkipCache(),
                this.getLanguage().loadSkipCache(),
            ]).then(() => this.trigger('after:save'));

            this.model.fetchedAttributes = this.model.getClonedAttributes();

            this.broadcastUpdate();
			logger.debug('<<< Exiting onSave()');
        };

        Espo.Ui.notifyWait();

        if (this.isNew) {
            this.model
                .save()
                .then(() => onSave())
                .catch(() => this.enableButtons());

			logger.error('Exception in save()');
            return;
        }

        const attributes = this.model.getClonedAttributes();
		logger.debug(`save(): attributes → ${attributes}`);

        if (this.model.fetchedAttributes.label === attributes.label) {
            delete attributes.label;
        }

        if (
            this.model.fetchedAttributes.tooltipText === attributes.tooltipText ||
            !this.model.fetchedAttributes.tooltipText && !attributes.tooltipText
        ) {
            delete attributes.tooltipText;
        }

        if ('translatedOptions' in attributes) {
            if (_.isEqual(this.model.fetchedAttributes.translatedOptions, attributes.translatedOptions)) {
                delete attributes.translatedOptions;
            }
        }

        this.model
            .save(attributes, {patch: true})
            .then(() => onSave())
            .catch(() => this.enableButtons());
			logger.debug('<<< Exiting save()');
    }

    resetToDefault() {
		logger.debug('>>> Entering resetToDefault()');
        this.confirm(this.translate('confirmation', 'messages'), () => {
            Espo.Ui.notify(this.translate('pleaseWait', 'messages'));

            Espo.Ajax.postRequest('FieldManager/action/resetToDefault', {
                scope: this.scope,
                name: this.field,
            }).then(() => {
                Promise
                .all([
                    this.getMetadata().loadSkipCache(),
                    this.getLanguage().loadSkipCache(),
                ])
                .then(() => {
                    this.setIsNotChanged();

                    this.setupFieldData(() => {
                        Espo.Ui.success(this.translate('Done'));

                        this.reRender();
                        this.broadcastUpdate();
                    });
                });
            });
        });
    }

    broadcastUpdate() {
		logger.debug('>>> Entering broadcastUpdate()');
        this.getHelper().broadcastChannel.postMessage('update:metadata');
        this.getHelper().broadcastChannel.postMessage('update:language');
        this.getHelper().broadcastChannel.postMessage('update:settings');
		logger.debug('<<< Exiting broadcastUpdate()');
    }

    actionClose() {
		logger.debug('>>> Entering actionClose()');
        this.setIsNotChanged();

        this.getRouter().navigate('#Admin/fieldManager/scope=' + this.scope, {trigger: true});
		logger.debug('<<< Exiting actionClose()');
    }

    setConfirmLeaveOut(value) {
		logger.debug(`>>> Entering setConfirmLeaveOut(value=${value})`);
        this.getRouter().confirmLeaveOut = value;
		logger.debug(`<<< Exiting setConfirmLeaveOut(value=${value})`);
    }

    setIsChanged() {
		logger.debug('>>> Entering setIsChanged()');
        this.isChanged = true;
        this.setConfirmLeaveOut(true);
    }

    setIsNotChanged() {
		logger.debug('>>> Entering setIsNotChanged()');
        this.isChanged = false;
        this.setConfirmLeaveOut(false);
    }
}

export default FieldManagerEditView;
