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
import ViewDetailsModalView from 'views/admin/field-manager/modals/view-details';
const logger = console;

class FieldManagerListView extends View {

    template = 'admin/field-manager/list'

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            scope: this.scope,
            fieldDefsArray: this.fieldDefsArray,
            typeList: this.typeList,
            hasAddField: this.hasAddField,
        };
    }

    events = {
        /** @this FieldManagerListView */
        'click [data-action="removeField"]': function (e) {
			logger.debug(`>>> Entering function(e=${e})`);
            const field = $(e.currentTarget).data('name');

			logger.debug(`function(e=${e}): field → ${field}`);
            this.removeField(field);
			logger.debug(`<<< Exiting function(e=${e})`);
        },
        /** @this FieldManagerListView */
        'keyup input[data-name="quick-search"]': function (e) {
            this.processQuickSearch(e.currentTarget.value);
        },
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.addActionHandler('viewDetails', (e, target) => this.viewDetails(target.dataset.name));

        this.scope = this.options.scope;

		logger.debug(`setup(): this.scope → ${this.scope}`);
        this.isCustomizable =
            !!this.getMetadata().get(`scopes.${this.scope}.customizable`) &&
            this.getMetadata().get(`scopes.${this.scope}.entityManager.fields`) !== false;

        this.hasAddField = true;

		logger.debug(`setup(): this.hasAddField → ${this.hasAddField}`);
        const entityManagerData = this.getMetadata().get(['scopes', this.scope, 'entityManager']) || {};
		logger.debug(`setup(): entityManagerData → ${entityManagerData}`);

        if ('addField' in entityManagerData) {
            this.hasAddField = entityManagerData.addField;
			logger.debug('<<< Exiting setup()');
        }

        this.wait(
            this.buildFieldDefs()
        );
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        this.$noData = this.$el.find('.no-data');

        this.$el.find('input[data-name="quick-search"]').focus();
		logger.debug('<<< Exiting afterRender()');
    }

    buildFieldDefs() {
		logger.debug('>>> Entering buildFieldDefs()');
		logger.debug('<<< Exiting buildFieldDefs()');
        return this.getModelFactory().create(this.scope).then(model => {
            this.fields = model.defs.fields;

			logger.debug(`buildFieldDefs(): this.fields → ${this.fields}`);
            this.fieldList = Object.keys(this.fields).sort();
            this.fieldDefsArray = [];

            this.fieldList.forEach(field => {
                const defs = /** @type {Record} */this.fields[field];

                this.fieldDefsArray.push({
                    name: field,
                    isCustom: defs.isCustom || false,
                    type: defs.type,
                    label: this.translate(field, 'fields', this.scope),
                    isEditable: !defs.customizationDisabled &&
                        !defs.utility &&
                        this.isCustomizable,
                });
            });

            this.fieldDefsArray = this.fieldDefsArray.sort((a, b) => {
			logger.debug(`buildFieldDefs(): this.fieldDefsArray → ${this.fieldDefsArray}`);
                if (a.isEditable && !b.isEditable) {
                    return -1;
                }

                if (!a.isEditable && b.isEditable) {
                    return 1;
                }

                return 0;
            })
        });
    }

    removeField(field) {
		logger.debug(`>>> Entering removeField(field=${field})`);
        const msg = this.translate('confirmRemove', 'messages', 'FieldManager')
            .replace('{field}', field);

		logger.debug(`removeField(field=${field}): msg → ${msg}`);
        this.confirm(msg, () => {
            Espo.Ui.notifyWait();

            Espo.Ajax.deleteRequest('Admin/fieldManager/' + this.scope + '/' + field).then(() => {
                Espo.Ui.success(this.translate('Removed'));

                this.$el.find(`tr[data-name="${field}"]`).remove();

                this.getMetadata()
                    .loadSkipCache()
                    .then(() => {
                        this.buildFieldDefs()
                            .then(() => {
                                this.broadcastUpdate();

								logger.debug(`<<< Exiting removeField(field=${field})`);
                                return this.reRender();
                            })
                            .then(() => Espo.Ui.success(this.translate('Removed')))
                    });
            });
        });
    }

    broadcastUpdate() {
		logger.debug('>>> Entering broadcastUpdate()');
        this.getHelper().broadcastChannel.postMessage('update:metadata');
        this.getHelper().broadcastChannel.postMessage('update:language');
		logger.debug('<<< Exiting broadcastUpdate()');
    }

    processQuickSearch(text) {
		logger.debug(`>>> Entering processQuickSearch(text=${text})`);
        text = text.trim();

		logger.debug(`processQuickSearch(text=${text}): text → ${text}`);
        const $noData = this.$noData;

        $noData.addClass('hidden');

        if (!text) {
            this.$el.find('table tr.field-row').removeClass('hidden');

            return;
        }

        const matchedList = [];

        const lowerCaseText = text.toLowerCase();
		logger.debug(`processQuickSearch(text=${text}): lowerCaseText → ${lowerCaseText}`);

        this.fieldDefsArray.forEach(item => {
            let matched = false;

            if (
                item.label.toLowerCase().indexOf(lowerCaseText) === 0 ||
                item.name.toLowerCase().indexOf(lowerCaseText) === 0
            ) {
                matched = true;
            }

            if (!matched) {
                const wordList = item.label.split(' ')
                    .concat(
                        item.label.split(' ')
                    );

				logger.debug(`processQuickSearch(text=${text}): wordList → ${wordList}`);
                wordList.forEach((word) => {
                    if (word.toLowerCase().indexOf(lowerCaseText) === 0) {
                        matched = true;
                    }
                });
            }

            if (matched) {
                matchedList.push(item.name);
            }
        });

        if (matchedList.length === 0) {
            this.$el.find('table tr.field-row').addClass('hidden');

            $noData.removeClass('hidden');

            return;
        }

        this.fieldDefsArray
            .map(item => item.name)
            .forEach(field => {
                const $row = this.$el.find(`table tr.field-row[data-name="${field}"]`);

                if (!~matchedList.indexOf(field)) {
                    $row.addClass('hidden');

                    return;
                }

                $row.removeClass('hidden');
            });
			logger.debug(`<<< Exiting processQuickSearch(text=${text})`);
    }

    /**
     * @private
     * @param {string} name
     */
    async viewDetails(name) {
		logger.debug(`>>> Entering viewDetails(name=${name})`);
        const view = new ViewDetailsModalView({
            field: name,
            entityType: this.scope,
        });

		logger.debug(`viewDetails(name=${name}): view → ${view}`);
        await this.assignView('modal', view);

        await view.render();
		logger.debug(`<<< Exiting viewDetails(name=${name})`);
    }
}

export default FieldManagerListView;
