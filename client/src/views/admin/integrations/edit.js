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

export default class IntegrationsEditView extends View {

    template = 'admin/integrations/edit'

    /**
     * @protected
     * @type {string}
     */
    integration

    /**
     * @private
     * @type {string|null}
     */
    helpText = null

    /**
     * @private
     * @type {{name: string, label: string}[]}
     */
    fieldDataList

    /**
     * @private
     * @type {string[]}
     */
    fieldList

    data() {
		logger.info('>>> Entering data()');
		logger.info('<<< Exiting data()');
        return {
            integration: this.integration,
            fieldDataList: this.fieldDataList,
            helpText: this.helpText,
        };
    }

    setup() {
		logger.info('>>> Entering setup()');
        this.addActionHandler('save', () => this.save());
        this.addActionHandler('cancel', () => this.actionCancel());

        this.integration = this.options.integration;

		logger.debug(`setup(): this.integration → ${this.integration}`);
        if (this.getLanguage().has(this.integration, 'help', 'Integration')) {
            this.helpText = this.translate(this.integration, 'help', 'Integration');
        }

        this.fieldList = [];
        this.fieldDataList = [];

        this.model = new Model({}, {
            entityType: 'Integration',
            urlRoot: 'Integration',
        });

		logger.debug(`setup(): this.fieldList → ${this.fieldList}`);
		logger.debug(`setup(): this.fieldDataList → ${this.fieldDataList}`);
        this.model.id = this.integration;

        const fieldDefs = {
            enabled: {
                required: true,
                type: 'bool',
            },
        };

        const fields = /** @type {Record<string, Record>} */
            this.getMetadata().get(`integrations.${this.integration}.fields`) ?? {};

        Object.keys(fields).forEach(name => {
            const defs = {...fields[name]};

            fieldDefs[name] = defs;

            let label = this.translate(name, 'fields', 'Integration');
			logger.debug(`setup(): label → ${label}`);

            if (defs.labelTranslation) {
                label = this.getLanguage().translatePath(defs.labelTranslation);
            }

            this.fieldDataList.push({
                name: name,
                label: label,
            });
        });

        this.model.setDefs({fields: fieldDefs});
        this.model.populateDefaults();

        this.wait(
            (async () => {
                await this.model.fetch();
				const _start_setup_68 = Date.now();
				logger.debug(`setup(): API call took ${Date.now() - _start_setup_68} ms`);

                this.createFieldView('bool', 'enabled');

                Object.keys(fields).forEach(name => {
                    this.createFieldView(fields[name].type, name, undefined, fields[name]);
                });
				logger.info('<<< Exiting setup()');
            })()
        );
    }

    /**
     * @private
     */
    actionCancel() {
		logger.info('>>> Entering actionCancel()');
        this.getRouter().navigate('#Admin/integrations', {trigger: true});
		logger.info('<<< Exiting actionCancel()');
    }

    /**
     * @protected
     * @param {string} name
     */
    hideField(name) {
		logger.info(`>>> Entering hideField(name=${name})`);
        this.$el.find('label[data-name="' + name + '"]').addClass('hide');
        this.$el.find('div.field[data-name="' + name + '"]').addClass('hide');

        const view = this.getView(name);
		logger.debug(`hideField(name=${name}): view → ${view}`);

        if (view) {
            view.disabled = true;
			logger.debug(`hideField(name=${name}): view.disabled → ${view.disabled}`);
        }
    }

    /**
     * @protected
     * @param {string} name
     */
    showField(name) {
		logger.info(`>>> Entering showField(name=${name})`);
        this.$el.find(`label[data-name="${name}"]`).removeClass('hide');
        this.$el.find(`div.field[data-name="${name}"]`).removeClass('hide');

        const view = this.getFieldView(name);
		logger.debug(`showField(name=${name}): view → ${view}`);

        if (view) {
            view.disabled = false;
			logger.debug(`showField(name=${name}): view.disabled → ${view.disabled}`);
        }
    }

    /**
     * @since 9.0.0
     * @param {string} name
     * @return {import('views/fields/base').default}
     */
    getFieldView(name) {
		logger.info(`>>> Entering getFieldView(name=${name})`);
		logger.info(`<<< Exiting getFieldView(name=${name})`);
        return this.getView(name)
    }

    afterRender() {
		logger.info('>>> Entering afterRender()');
        if (!this.model.attributes.enabled) {
            this.fieldDataList.forEach(it => this.hideField(it.name));
        }

        this.listenTo(this.model, 'change:enabled', () => {
            if (this.model.attributes.enabled) {
                this.fieldDataList.forEach(it => this.showField(it.name));
            } else {
                this.fieldDataList.forEach(it => this.hideField(it.name));
				logger.info('<<< Exiting afterRender()');
            }
        });
    }

    /**
     * @protected
     * @param {string} type
     * @param {string} name
     * @param {boolean} [readOnly]
     * @param {Record} [params]
     */
    createFieldView(type, name, readOnly, params) {
		logger.info(`>>> Entering createFieldView(type=${type},name=${name},readOnly=${readOnly},params=${params})`);
        const viewName = this.model.getFieldParam(name, 'view') || this.getFieldManager().getViewName(type);

		logger.debug(`createFieldView(type=${type},name=${name},readOnly=${readOnly},params=${params}): viewName → ${viewName}`);
        let labelText = undefined;
		logger.debug(`createFieldView(type=${type},name=${name},readOnly=${readOnly},params=${params}): labelText → ${labelText}`);

        if (params && params.labelTranslation) {
            labelText = this.getLanguage().translatePath(params.labelTranslation);
        }

        this.createView(name, viewName, {
            name: name,
            model: this.model,
            selector: `.field[data-name="${name}"]`,
            params: params,
            mode: readOnly ? 'detail' : 'edit',
            readOnly: readOnly,
            labelText: labelText,
        });

        this.fieldList.push(name);
		logger.info(`<<< Exiting createFieldView(type=${type},name=${name},readOnly=${readOnly},params=${params})`);
    }

    /**
     * @protected
     */
    save() {
		logger.info('>>> Entering save()');
        this.fieldList.forEach(field => {
            const view = this.getFieldView(field);
			logger.debug(`save(): view → ${view}`);

            if (!view.readOnly) {
                view.fetchToModel();
            }
        });

        let notValid = false;
		logger.debug(`save(): notValid → ${notValid}`);

        this.fieldList.forEach(field => {
            const fieldView = this.getFieldView(field);
			logger.debug(`save(): fieldView → ${fieldView}`);

            if (fieldView && !fieldView.disabled) {
                notValid = fieldView.validate() || notValid;
            }
        });

        if (notValid) {
            Espo.Ui.error(this.translate('Not valid'));

            return;
        }

        this.listenToOnce(this.model, 'sync', () => {
            Espo.Ui.success(this.translate('Saved'));
        });

        Espo.Ui.notify(this.translate('saving', 'messages'));

        this.model.save();
		logger.info('<<< Exiting save()');
    }
}
