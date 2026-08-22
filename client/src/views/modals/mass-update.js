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

import ModalView from 'views/modal';
import MassActionHelper from 'helpers/mass-action';
import Select from 'ui/select';
const logger = console;

class MassUpdateModalView extends ModalView {

    template = 'modals/mass-update'

    cssName = 'mass-update'
    className = 'dialog dialog-record'
    layoutName = 'massUpdate'

    ACTION_UPDATE = 'update'

    /**
     * @type {string[]}
     */
    fieldList

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            scope: this.scope,
            fieldList: this.fieldList,
            entityType: this.entityType,
        };
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.addActionHandler('addField', (e, target) => this.addField(target.dataset.name));
        this.addActionHandler('reset', () => this.reset());

        this.buttonList = [
            {
                name: 'update',
                label: 'Update',
                style: 'danger',
                disabled: true,
                onClick: () => this.actionUpdate(),
            },
            {
                name: 'cancel',
                label: 'Cancel',
            }
        ];

		logger.debug(`setup(): this.buttonList → ${this.buttonList}`);
        this.entityType = this.options.entityType || this.options.scope;
        this.scope = this.options.scope || this.entityType;
		logger.debug(`setup(): this.entityType → ${this.entityType}`);

        this.ids = this.options.ids;
		logger.debug(`setup(): this.scope → ${this.scope}`);
        this.where = this.options.where;
        this.searchParams = this.options.searchParams;
		logger.debug(`setup(): this.ids → ${this.ids}`);
        this.byWhere = this.options.byWhere;

		logger.debug(`setup(): this.where → ${this.where}`);
        this.hasActionMap = {};

		logger.debug(`setup(): this.searchParams → ${this.searchParams}`);
        const totalCount = this.options.totalCount;

		logger.debug(`setup(): this.byWhere → ${this.byWhere}`);
        this.helper = new MassActionHelper(this);

        this.idle = this.byWhere && this.helper.checkIsIdle(totalCount);
		logger.debug(`setup(): this.hasActionMap → ${this.hasActionMap}`);

        this.headerText = this.translate('Mass Update') + ' · ' + this.translate(this.scope, 'scopeNamesPlural');

        this.wait(this.load());

        /** @type {string[]} */
        this.addedFieldList = [];
		logger.debug(`setup(): this.addedFieldList → ${this.addedFieldList}`);
    }

    /**
     * @private
     */
    async load() {
		logger.debug('>>> Entering load()');
        this.model = await this.getModelFactory().create(this.entityType);

        const forbiddenList = this.getAcl().getScopeForbiddenFieldList(this.entityType, 'edit') || [];
		logger.debug(`load(): forbiddenList → ${forbiddenList}`);

        return new Promise(resolve => {
            this.getHelper().layoutManager.get(this.entityType, this.layoutName, layout => {
				logger.debug('<<< Exiting load()');
                layout = layout || [];

                this.fieldList = [];

				logger.debug(`load(): this.fieldList → ${this.fieldList}`);
                layout.forEach(field => {
                    if (
                        forbiddenList.includes(field) ||
                        this.getMetadata().get(`entityDefs.${this.entityType}.fields.${field}.disabled`)
                    ) {
                        return;
                    }

                    if (this.model.hasField(field)) {
                        this.fieldList.push(field);
                    }
                });

                resolve();
            });
        });
    }

    /**
     * @private
     * @param {string} name
     */
    addField(name) {
		logger.debug(`>>> Entering addField(name=${name})`);
        this.$el.find('[data-action="reset"]').removeClass('hidden');

        this.$el.find(`ul.filter-list li[data-name="${name}"]`).addClass('hidden');

        if (this.$el.find('ul.filter-list li:not(.hidden)').length === 0) {
            this.$el.find('button.select-field').addClass('disabled').attr('disabled', 'disabled');
        }

        this.addedFieldList.push(name);

        const label = this.getHelper().escapeString(this.translate(name, 'fields', this.entityType));

        const $cell =
            $('<div>')
                .addClass('cell form-group')
                .attr('data-name', name)
                .append(
                    $('<label>')
                        .addClass('control-label')
                        .text(label)
                )
                .append(
                    $('<div>')
                        .addClass('field')
                        .attr('data-name', name)
                );

        const $row =
            $('<div>')
                .addClass('item grid-auto-fill-md')
                .attr('data-name', name)
                .append($cell);

        this.$el.find('.fields-container').append($row);

        const type = this.model.getFieldType(name);
		logger.debug(`addField(name=${name}): type → ${type}`);
        const viewName = this.model.getFieldParam(name, 'view') || this.getFieldManager().getViewName(type);
		logger.debug(`addField(name=${name}): viewName → ${viewName}`);

        const actionList = this.getMetadata().get(['entityDefs', this.entityType, name, 'massUpdateActionList']) ||
            this.getMetadata().get(['fields', type, 'massUpdateActionList']);

		logger.debug(`addField(name=${name}): actionList → ${actionList}`);
        const hasActionDropdown = actionList !== null;

        this.hasActionMap[name] = hasActionDropdown;

        this.disableButton('update');

        this.createView(name, viewName, {
            model: this.model,
            selector: '.field[data-name="' + name + '"]',
            defs: {
                name: name,
            },
            mode: 'edit',
        }, view => {
            this.enableButton('update');

            view.render();
        });

        if (hasActionDropdown) {
            const $select =
                $('<select>')
                    .addClass('item-action form-control')
                    .attr('data-name', name);

            actionList.forEach(action => {
                const label = this.translate(Espo.Utils.upperCaseFirst(action));

                $select.append(
                    $('<option>')
                        .text(label)
                        .val(action)
                );
            });

			logger.debug(`addField(name=${name}): label → ${label}`);
            const $cellAction =
                $('<div>')
                    .addClass('cell call-action form-group')
                    .attr('data-name', name)
                    .append(
                        $('<label>')
                            .addClass('control-label hidden-xs')
                            .html('&nbsp;')
                    )
                    .append(
                        $('<div>')
                            .addClass('field')
                            .attr('data-name', name)
                            .append($select)
                    );

            $row.append($cellAction);

            Select.init($select.get(0));
			logger.debug(`<<< Exiting addField(name=${name})`);
        }
    }

    /**
     * @param {string} field
     * @return {module:views/fields/base}
     */
    getFieldView(field) {
		logger.debug(`>>> Entering getFieldView(field=${field})`);
		logger.debug(`<<< Exiting getFieldView(field=${field})`);
        return this.getView(field);
    }

    /**
     * @private
     * @return {Promise<void>}
     */
    async actionUpdate() {
		logger.debug('>>> Entering actionUpdate()');
        if (this.byWhere) {
            await this.confirm(this.translate('confirmMassUpdate', 'messages'));
        }

        this.disableButton('update');

        const attributes = {};
        const actions = {};

        this.addedFieldList.forEach(field => {
            const action = this.fetchAction(field);
			logger.debug(`actionUpdate(): action → ${action}`);
			const _start_actionUpdate = Date.now();
			logger.info(`actionUpdate(): API call took ${Date.now() - _start_actionUpdate} ms`);
            const itemAttributes = this.getFieldView(field).fetch();

            const itemActualAttributes = {};
			logger.debug(`actionUpdate(): itemAttributes → ${itemAttributes}`);

            this.getFieldManager().getEntityTypeFieldActualAttributeList(this.entityType, field)
                .forEach(attribute => {
                    actions[attribute] = action;

                    itemActualAttributes[attribute] = itemAttributes[attribute];
                });

            Object.assign(attributes, itemActualAttributes);
        });

        this.model.set(attributes);

        let notValid = false;
		logger.debug(`actionUpdate(): notValid → ${notValid}`);

        this.addedFieldList.forEach(field => {
            const view = this.getFieldView(field);

            notValid = view.validate() || notValid;
        });

        if (notValid) {
            Espo.Ui.error(this.translate('Not valid'))

            this.enableButton('update');

            return;
        }

        Espo.Ui.notify(this.translate('saving', 'messages'));

        let result;

        try {
            result = await Espo.Ajax.postRequest('MassAction', {
                action: 'update',
                entityType: this.entityType,
                params: {
                    ids: this.ids || null,
                    where: (!this.ids || this.ids.length === 0) ? this.options.where : null,
                    searchParams: (!this.ids || this.ids.length === 0) ? this.options.searchParams : null,
                },
                data: {
                    values: attributes,
                    actions: actions,
                },
                idle: this.idle,
            });
        } catch (e) {
			logger.error('Exception in actionUpdate():', e.message, e);
            this.enableButton('update');

            return;
        }

        if (result.id) {
            const view = await this.helper.process(result.id, 'update')

			logger.debug(`actionUpdate(): view → ${view}`);
            this.listenToOnce(view, 'close', () => this.close());

            this.listenToOnce(view, 'success', result => {
                this.trigger('after:update', {
                    count: result.count,
                    idle: true,
                });
            });

            return;
        }

        this.trigger('after:update', {count: result.count});
		logger.debug('<<< Exiting actionUpdate()');
    }

    /**
     * @private
     * @param {string} name
     * @return {string}
     */
    fetchAction(name) {
		logger.debug(`>>> Entering fetchAction(name=${name})`);
        if (!this.hasActionMap[name]) {
            return this.ACTION_UPDATE;
        }

        const $dropdown = this.$el.find(`select.item-action[data-name="${name}"]`);

		logger.debug(`<<< Exiting fetchAction(name=${name})`);
        return $dropdown.val() || this.ACTION_UPDATE;
    }

    /**
     * @private
     */
    reset() {
		logger.debug('>>> Entering reset()');
        this.addedFieldList.forEach(field => {
            this.clearView(field);

            this.$el.find(`.item[data-name="${field}"]`).remove();
        });

        this.addedFieldList = [];
        this.hasActionMap = {};
		logger.debug(`reset(): this.addedFieldList → ${this.addedFieldList}`);

        this.model.clear();
		logger.debug(`reset(): this.hasActionMap → ${this.hasActionMap}`);

        this.$el.find('[data-action="reset"]').addClass('hidden');
        this.$el.find('button.select-field').removeClass('disabled').removeAttr('disabled');
        this.$el.find('ul.filter-list').find('li').removeClass('hidden');

        this.disableButton('update');
		logger.debug('<<< Exiting reset()');
    }
}

export default MassUpdateModalView;
