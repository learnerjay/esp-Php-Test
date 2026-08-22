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

/** @module views/record/panels/side */

import View from 'view';
const logger = console;

/**
 * @typedef {Object} module:views/record/panels/side~defs
 * @property [buttonList]
 * @property [actionList]
 * @property [fieldList]
 * @property [tabNumber] For internal purposes.
 * @property [isForm] Is form.
 */

/**
 * A side panel.
 */
class SidePanelView extends View {

    template = 'record/panels/side'

    /**
     * A field defs.
     *
     * @typedef module:views/record/panels/side~field
     *
     * @property {string} name
     * @property {string} [labelText] A translated label text.
     * @property {string} [labelTranslation] A label translation. As of v10.0.
     * @property {string} [view] A view name.
     * @property {boolean} [isAdditional]
     * @property {boolean} [readOnly]
     * @property {Object.<string,*>} [options] Options.
     * @property {string} [viewKey] Not to be set. For internal purposes.
     */

    /**
     * A field list.
     *
     * @protected
     * @type {module:views/record/panels/side~field[]}
     */
    fieldList = null

    /**
     * A mode.
     *
     * @protected
     * @type {'list'|'detail'|'edit'}
     */
    mode = 'detail'

    /**
     * @protected
     * @type {module:views/record/panels-container~action[]}
     */
    actionList

    /**
     * @protected
     * @type {Array<module:views/record/panels-container~action|false>}
     */
    buttonList

    /**
     * Read-only.
     *
     * @protected
     */
    readOnly = false

    /**
     * Disable inline edit.
     *
     * @protected
     */
    inlineEditDisabled = false

    /**
     * Disabled.
     *
     * @internal
     */
    disabled = false

    /**
     * @protected
     * @type {module:views/record/panels/side~defs}
     */
    defs

    /**
     * @protected
     * @type {import('views/record/base').default}
     */
    recordViewObject

    events = {
        /** @this SidePanelView */
        'click .action': function (e) {
			logger.debug(`>>> Entering function(e=${e})`);
            Espo.Utils.handleAction(this, e.originalEvent, e.currentTarget, {
                actionItems: [...this.buttonList, ...this.actionList],
                className: 'panel-action',
            });
			logger.debug(`<<< Exiting function(e=${e})`);
        },
    }

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            fieldList: this.getFieldList(),
            hiddenFields: this.recordHelper.getHiddenFields(),
        };
    }

    init() {
		logger.debug('>>> Entering init()');
        this.panelName = this.options.panelName;
        this.defs = this.options.defs || {};
        this.recordHelper = this.options.recordHelper;
		logger.debug(`init(): this.panelName → ${this.panelName}`);

        if ('disabled' in this.options) {
			logger.debug(`init(): this.defs → ${this.defs}`);
            this.disabled = this.options.disabled;
        }

		logger.debug(`init(): this.recordHelper → ${this.recordHelper}`);
		logger.debug(`init(): this.disabled → ${this.disabled}`);
        this.buttonList = Espo.Utils.clone(this.defs.buttonList || this.buttonList || []);
        this.actionList = Espo.Utils.clone(this.defs.actionList || this.actionList || []);

        this.fieldList = this.options.fieldList || this.fieldList || this.defs.fieldList || [];

        this.mode = this.options.mode || this.mode;

		logger.debug(`init(): this.fieldList → ${this.fieldList}`);
        this.readOnlyLocked = this.options.readOnlyLocked || this.readOnly;
        this.readOnly = this.readOnly || this.options.readOnly;
		logger.debug(`init(): this.mode → ${this.mode}`);
        this.inlineEditDisabled = this.inlineEditDisabled || this.options.inlineEditDisabled;

		logger.debug(`init(): this.readOnlyLocked → ${this.readOnlyLocked}`);
        this.recordViewObject = /** @type {import('views/record/base').default} */
            this.options.recordViewObject;
			logger.debug(`init(): this.readOnly → ${this.readOnly}`);
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.setupFields();

        this.fieldList = this.fieldList.map(d => {
            let item = d;

            if (typeof item !== 'object') {
                item = {
                    name: item,
                    viewKey: item + 'Field'
                };
            }

            item = Espo.Utils.clone(item);

            item.viewKey = item.name + 'Field';
            item.label = item.label || item.name;

            if (item.labelTranslation) {
				logger.debug(`setup(): item.label → ${item.label}`);
				logger.debug(`setup(): item.viewKey → ${item.viewKey}`);
                item.labelText = this.getLanguage().translatePath(item.labelTranslation);
            }

            if (this.recordHelper.getFieldStateParam(item.name, 'hidden') !== null) {
                item.hidden = this.recordHelper.getFieldStateParam(item.name, 'hidden');
            } else {
                this.recordHelper.setFieldStateParam(item.name, 'hidden', item.hidden || false);
            }

            return item;
        });

        this.fieldList = this.fieldList.filter((item) => {
            if (!item.name) {
                return;
            }

            if (!item.isAdditional) {
                if (!(item.name in (((this.model.defs || {}).fields) || {}))) return;
            }

            return true;
        });

        this.createFields();
		logger.debug('<<< Exiting setup()');
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        if (this.$el.children().length === 0 && this.defs.isForm) {
            this.$el.parent().addClass('hidden');
			logger.debug('<<< Exiting afterRender()');
        }
    }

    /**
     * Set up fields.
     *
     * @protected
     */
    setupFields() {}

    /**
     * Create a field view.
     *
     * @protected
     * @param {string} field A field name.
     * @param {string|null} [viewName] A view name/path.
     * @param {Object<string,*>} [params] Field params.
     * @param {'detail'|'edit'|'list'|null} [mode='edit'] A mode.
     * @param {boolean} [readOnly] Read-only.
     * @param {Object<string,*>} [options] View options.
     */
    createField(field, viewName, params, mode, readOnly, options) {
		logger.debug(`>>> Entering createField(field=${field},viewName=${viewName},params=${params},mode=${mode},readOnly=${readOnly},options=${options})`);
        const type = this.model.getFieldType(field) || 'base';

        viewName = viewName ||
            this.model.getFieldParam(field, 'view') ||
            this.getFieldManager().getViewName(type);
			logger.debug(`createField(field=${field},viewName=${viewName},params=${params},mode=${mode},readOnly=${readOnly},options=${options}): type → ${type}`);

        const o = {
            model: this.model,
            selector: '.field[data-name="' + field + '"]',
            defs: {
                name: field,
                params: params || {},
            },
            mode: mode || this.mode,
            dataObject: this.options.dataObject,
        };

        if (options) {
            for (const param in options) {
                o[param] = options[param];
            }
        }

        let readOnlyLocked = this.readOnlyLocked;

        if (this.readOnly) {
            o.readOnly = true;
			logger.debug(`createField(field=${field},viewName=${viewName},params=${params},mode=${mode},readOnly=${readOnly},options=${options}): o.readOnly → ${o.readOnly}`);
        }
        else {
            if (readOnly !== null) {
                o.readOnly = readOnly;
            }
        }

        if (readOnly) {
            readOnlyLocked = true;
        }

        if (this.inlineEditDisabled) {
            o.inlineEditDisabled = true;
			logger.debug(`createField(field=${field},viewName=${viewName},params=${params},mode=${mode},readOnly=${readOnly},options=${options}): o.inlineEditDisabled → ${o.inlineEditDisabled}`);
        }

        if (this.recordHelper.getFieldStateParam(field, 'hidden')) {
            o.disabled = true;
			logger.debug(`createField(field=${field},viewName=${viewName},params=${params},mode=${mode},readOnly=${readOnly},options=${options}): o.disabled → ${o.disabled}`);
        }

        if (this.recordHelper.getFieldStateParam(field, 'hiddenLocked')) {
            o.disabledLocked = true;
			logger.debug(`createField(field=${field},viewName=${viewName},params=${params},mode=${mode},readOnly=${readOnly},options=${options}): o.disabledLocked → ${o.disabledLocked}`);
        }

        if (this.recordHelper.getFieldStateParam(field, 'readOnly')) {
            o.readOnly = true;
        }

        if (this.recordHelper.getFieldStateParam(field, 'required') !== null) {
            o.defs.params.required = this.recordHelper.getFieldStateParam(field, 'required');
        }

        if (!readOnlyLocked && this.recordHelper.getFieldStateParam(field, 'readOnlyLocked')) {
            readOnlyLocked = true;
        }

        if (readOnlyLocked) {
            o.readOnlyLocked = readOnlyLocked;
			logger.debug(`createField(field=${field},viewName=${viewName},params=${params},mode=${mode},readOnly=${readOnly},options=${options}): o.readOnlyLocked → ${o.readOnlyLocked}`);
        }

        if (this.recordHelper.hasFieldOptionList(field)) {
            o.customOptionList = this.recordHelper.getFieldOptionList(field);
        }

        if (this.recordViewObject) {
            o.validateCallback = () => this.recordViewObject.validateField(field);
        }

        o.recordHelper = this.recordHelper;
		logger.debug(`createField(field=${field},viewName=${viewName},params=${params},mode=${mode},readOnly=${readOnly},options=${options}): o.recordHelper → ${o.recordHelper}`);

        const viewKey = field + 'Field';
		logger.debug(`createField(field=${field},viewName=${viewName},params=${params},mode=${mode},readOnly=${readOnly},options=${options}): viewKey → ${viewKey}`);

        this.createView(viewKey, viewName, o);
		logger.debug(`<<< Exiting createField(field=${field},viewName=${viewName},params=${params},mode=${mode},readOnly=${readOnly},options=${options})`);
    }

    /**
     * @private
     */
    createFields() {
		logger.debug('>>> Entering createFields()');
        this.getFieldList().forEach(item => {
            let view = null;
            let field;
            let readOnly = null;

            if (typeof item === 'object') {
                field = item.name;
                view = item.view;

                if ('readOnly' in item) {
                    readOnly = item.readOnly;
                }
            }
            else {
                field = item;
            }

			logger.debug(`createFields(): field → ${field}`);
            if (!item.isAdditional && !(field in this.model.defs.fields)) {
                return;
            }

            readOnly = readOnly || false;

            this.createField(field, view, null, null, readOnly, item.options);
        });
		logger.debug('<<< Exiting createFields()');
    }

    /**
     * Get field views.
     *
     * @return {Object.<string, module:views/fields/base>}
     */
    getFieldViews() {
		logger.debug('>>> Entering getFieldViews()');
        const fields = {};

        this.getFieldList().forEach(item => {
            if (this.hasView(item.viewKey)) {
                fields[item.name] = this.getView(item.viewKey);
            }
        });

		logger.debug('<<< Exiting getFieldViews()');
        return fields;
    }

    /**
     * Get a field list.
     *
     * @return {module:views/record/panels/side~field[]}
     */
    getFieldList() {
		logger.debug('>>> Entering getFieldList()');
        return this.fieldList.map(item => {
            if (typeof item !== 'object') {
                return {
                    name: item,
                };
            }

		logger.debug('<<< Exiting getFieldList()');
            return item;
        });
    }

    /**
     * @return {module:views/record/panels-container~action[]}
     */
    getActionList() {
		logger.debug('>>> Entering getActionList()');
		logger.debug('<<< Exiting getActionList()');
        return this.actionList || [];
    }

    /**
     * @return {module:views/record/panels-container~button[]}
     */
    getButtonList() {
		logger.debug('>>> Entering getButtonList()');
		logger.debug('<<< Exiting getButtonList()');
        return this.buttonList || [];
    }

    /**
     * A `refresh` action.
     */
    async actionRefresh() {
		logger.debug('>>> Entering actionRefresh()');
        Espo.Ui.notifyWait();

		const _start_actionRefresh = Date.now();
        await this.model.fetch();

		logger.info(`actionRefresh(): API call took ${Date.now() - _start_actionRefresh} ms`);
        Espo.Ui.notify();
		logger.debug('<<< Exiting actionRefresh()');
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * Is tab-hidden.
     *
     * @return {boolean}
     */
    isTabHidden() {
		logger.debug('>>> Entering isTabHidden()');
        if (this.defs.tabNumber === -1 || typeof this.defs.tabNumber === 'undefined') {
            return false;
        }

        const parentView = this.getParentView();
		logger.debug(`isTabHidden(): parentView → ${parentView}`);

        if (!parentView) {
            return this.defs.tabNumber > 0;
        }

        // noinspection JSUnresolvedReference
        if (parentView && parentView.hasTabs) {
		logger.debug('<<< Exiting isTabHidden()');
            return parentView.currentTab !== this.defs.tabNumber;
        }

        return false;
    }
}

export default SidePanelView;
