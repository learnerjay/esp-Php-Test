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

import BaseRecordView from 'views/record/base';
const logger = console;

class PersonalDataRecordView extends BaseRecordView {

    template = 'personal-data/record/record'

    additionalEvents = {
        /** @this PersonalDataRecordView */
        'click .checkbox': function (e) {
			logger.debug(`>>> Entering function(e=${e})`);
            const name = $(e.currentTarget).data('name');

			logger.debug(`function(e=${e}): name → ${name}`);
            if (e.currentTarget.checked) {
                if (!~this.checkedFieldList.indexOf(name)) {
                    this.checkedFieldList.push(name);
                }

                if (this.checkedFieldList.length === this.fieldList.length) {
                    this.$el.find('.checkbox-all').prop('checked', true);
                } else {
                    this.$el.find('.checkbox-all').prop('checked', false);
                }
            } else {
                const index = this.checkedFieldList.indexOf(name);

                if (~index) {
                    this.checkedFieldList.splice(index, 1);
                }

                this.$el.find('.checkbox-all').prop('checked', false);
            }

            this.trigger('check', this.checkedFieldList);
			logger.debug(`<<< Exiting function(e=${e})`);
        },
        /** @this PersonalDataRecordView */
        'click .checkbox-all': function (e) {
            if (e.currentTarget.checked) {
                this.checkedFieldList = Espo.Utils.clone(this.fieldList);

                this.$el.find('.checkbox').prop('checked', true);
            } else {
                this.checkedFieldList = [];

                this.$el.find('.checkbox').prop('checked', false);
            }

            this.trigger('check', this.checkedFieldList);
        },
    }

    checkedFieldList

    data() {
		logger.debug('>>> Entering data()');
        const data = {};

        data.fieldDataList = this.getFieldDataList();
        data.scope = this.scope;
		logger.debug(`data(): data.scope → ${data.scope}`);
        data.editAccess = this.editAccess;
		logger.debug(`data(): data.editAccess → ${data.editAccess}`);

		logger.debug('<<< Exiting data()');
        return data;
    }

    setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        this.events = {
            ...this.additionalEvents,
            ...this.events,
        };

		logger.debug(`setup(): this.events → ${this.events}`);
        this.scope = this.model.entityType;

		logger.debug(`setup(): this.scope → ${this.scope}`);
        this.fieldList = [];
        this.checkedFieldList = [];

		logger.debug(`setup(): this.fieldList → ${this.fieldList}`);
        this.editAccess = this.getAcl().check(this.model, 'edit');

        const fieldDefs = this.getMetadata().get(['entityDefs', this.scope, 'fields']) || {};
		logger.debug(`setup(): fieldDefs → ${fieldDefs}`);
		logger.debug(`setup(): this.checkedFieldList → ${this.checkedFieldList}`);

        const fieldList = [];
		logger.debug(`setup(): fieldList → ${fieldList}`);

        for (const field in fieldDefs) {
            const defs = /** @type {Record} */fieldDefs[field];

            if (defs.isPersonalData) {
                fieldList.push(field);
            }
        }

        fieldList.forEach(field => {
            const type = fieldDefs[field].type;
            const attributeList = this.getFieldManager().getActualAttributeList(type, field);
			logger.debug(`setup(): attributeList → ${attributeList}`);

            let isNotEmpty = false;

            attributeList.forEach(attribute => {
                const value = this.model.get(attribute);

                if (value) {
                    if (Object.prototype.toString.call(value) === '[object Array]') {
                        if (value.length) {
                            return;
                        }
                    }

                    isNotEmpty = true;
                }
            });

            const hasAccess = !this.getAcl().getScopeForbiddenFieldList(this.scope).includes(field);
			logger.debug(`setup(): hasAccess → ${hasAccess}`);

            if (isNotEmpty && hasAccess) {
                this.fieldList.push(field);
            }
        });

        this.fieldList = this.fieldList.sort((v1, v2) => {
            return this.translate(v1, 'fields', this.scope)
                .localeCompare(this.translate(v2, 'fields', this.scope));
        });

        this.fieldList.forEach(field => {
            this.createField(field, null, null, 'detail', true);
        });
		logger.debug('<<< Exiting setup()');
    }

    getFieldDataList() {
		logger.debug('>>> Entering getFieldDataList()');
        const forbiddenList = this.getAcl().getScopeForbiddenFieldList(this.scope, 'edit');

		logger.debug(`getFieldDataList(): forbiddenList → ${forbiddenList}`);
        const list = [];

        this.fieldList.forEach(field => {
            list.push({
                name: field,
                key: field + 'Field',
                editAccess: this.editAccess && !~forbiddenList.indexOf(field),
            });
        });

		logger.debug('<<< Exiting getFieldDataList()');
        return list;
    }
}

export default PersonalDataRecordView;
