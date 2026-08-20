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

import EditForModalRecordView from 'views/record/edit-for-modal';
const logger = console;

class ExportRecordView extends EditForModalRecordView {

    formatList = null

    /**
     * @type {Object.<string, string[]>},
     */
    customParams = null


    setupBeforeFinal() {
		logger.debug('>>> Entering setupBeforeFinal()');
        this.formatList = this.options.formatList;
        this.scope = this.options.scope;

		logger.debug(`setupBeforeFinal(): this.formatList → ${this.formatList}`);
        const fieldsData = this.getExportFieldsData();
		logger.debug(`setupBeforeFinal(): fieldsData → ${fieldsData}`);

        this.setupExportFieldDefs(fieldsData);
		logger.debug(`setupBeforeFinal(): this.scope → ${this.scope}`);
        this.setupExportLayout(fieldsData);
        this.setupExportDynamicLogic();

        this.controlFormatField();
        this.listenTo(this.model, 'change:format', () => this.controlFormatField());

        this.controlAllFields();
        this.listenTo(this.model, 'change:exportAllFields', () => this.controlAllFields());

        super.setupBeforeFinal();
		logger.debug('<<< Exiting setupBeforeFinal()');
    }

    setupExportFieldDefs(fieldsData) {
		logger.debug(`>>> Entering setupExportFieldDefs(fieldsData=${fieldsData})`);
        const fieldDefs = {
            format: {
                type: 'enum',
                options: this.formatList,
            },
            fieldList: {
                type: 'multiEnum',
                options: fieldsData.list,
                required: true,
            },
            exportAllFields: {
                type: 'bool',
            },
        };

        this.customParams = {};

		logger.debug(`setupExportFieldDefs(fieldsData=${fieldsData}): this.customParams → ${this.customParams}`);
        this.formatList.forEach(format => {
            const fields = this.getFormatParamsDefs(format).fields || {};
			logger.debug(`setupExportFieldDefs(fieldsData=${fieldsData}): fields → ${fields}`);

            this.customParams[format] = [];

            for (const name in fields) {
                const newName = this.modifyParamName(format, name);
				logger.debug(`setupExportFieldDefs(fieldsData=${fieldsData}): newName → ${newName}`);

                this.customParams[format].push(name);

                fieldDefs[newName] = Espo.Utils.cloneDeep(fields[name]);
            }
        });

        this.model.setDefs({fields: fieldDefs});
		logger.debug(`<<< Exiting setupExportFieldDefs(fieldsData=${fieldsData})`);
    }

    setupExportLayout(fieldsData) {
		logger.debug(`>>> Entering setupExportLayout(fieldsData=${fieldsData})`);
        this.detailLayout = [];

		logger.debug(`setupExportLayout(fieldsData=${fieldsData}): this.detailLayout → ${this.detailLayout}`);
        const mainPanel = {
            rows: [
                [
                    {name: 'format'},
                    false
                ],
                [
                    {name: 'exportAllFields'},
                    false
                ],
                [
                    {
                        name: 'fieldList',
                        options: {
                            translatedOptions: fieldsData.translations,
                        },
                    }
                ],
            ]
        };

        this.detailLayout.push(mainPanel);

        this.formatList.forEach(format => {
            const rows = this.getFormatParamsDefs(format).layout || [];
			logger.debug(`setupExportLayout(fieldsData=${fieldsData}): rows → ${rows}`);

            rows.forEach(row => {
                row.forEach(item => {
                    item.name = this.modifyParamName(format, item.name);
                });
            })

            this.detailLayout.push({
                name: format,
                rows: rows,
            })
        });
		logger.debug(`<<< Exiting setupExportLayout(fieldsData=${fieldsData})`);
    }

    setupExportDynamicLogic() {
		logger.debug('>>> Entering setupExportDynamicLogic()');
        this.dynamicLogicDefs = {
            fields: {},
        };

		logger.debug(`setupExportDynamicLogic(): this.dynamicLogicDefs → ${this.dynamicLogicDefs}`);
        this.formatList.forEach(format => {
            const defs = this.getFormatParamsDefs(format).dynamicLogic || {};
			logger.debug(`setupExportDynamicLogic(): defs → ${defs}`);

            this.customParams[format].forEach(param => {
                const logic = defs[param] || {};

                if (!logic.visible) {
                    logic.visible = {};
                }

                if (!logic.visible.conditionGroup) {
                    logic.visible.conditionGroup = [];
                }

                logic.visible.conditionGroup.push({
                    type: 'equals',
                    attribute: 'format',
                    value: format,
                });

                const newName = this.modifyParamName(format, param);

                this.dynamicLogicDefs.fields[newName] = logic;
            });
        });
		logger.debug('<<< Exiting setupExportDynamicLogic()');
    }

    /**
     * @param {string} format
     * @return {string[]}
     */
    getFormatParamList(format) {
		logger.debug(`>>> Entering getFormatParamList(format=${format})`);
		logger.debug(`<<< Exiting getFormatParamList(format=${format})`);
        return Object.keys(this.getFormatParamsDefs(format).fields || {});
    }

    /**
     * @private
     * @return {Object.<string, *>}
     */
    getFormatParamsDefs(format) {
		logger.debug(`>>> Entering getFormatParamsDefs(format=${format})`);
        const defs = this.getMetadata().get(['app', 'export', 'formatDefs', format]) || {};

		logger.debug(`getFormatParamsDefs(format=${format}): defs → ${defs}`);
		logger.debug(`<<< Exiting getFormatParamsDefs(format=${format})`);
        return Espo.Utils.cloneDeep(defs.params || {});
    }

    /**
     * @param {string} format
     * @param {string} name
     * @return {string}
     */
    modifyParamName(format, name) {
		logger.debug(`>>> Entering modifyParamName(format=${format},name=${name})`);
		logger.debug(`<<< Exiting modifyParamName(format=${format},name=${name})`);
        return format + Espo.Utils.upperCaseFirst(name);
    }

    /**
     * @return {{
     *   translations: Object.<string, string>,
     *   list: string[]
     * }}
     */
    getExportFieldsData() {
		logger.debug('>>> Entering getExportFieldsData()');
        let fieldList = this.getFieldManager().getEntityTypeFieldList(this.scope);
        const forbiddenFieldList = this.getAcl().getScopeForbiddenFieldList(this.scope);
		logger.debug(`getExportFieldsData(): forbiddenFieldList → ${forbiddenFieldList}`);

        fieldList = fieldList.filter(item => {
		logger.debug(`getExportFieldsData(): fieldList → ${fieldList}`);
            return !~forbiddenFieldList.indexOf(item);
        });

        fieldList = fieldList.filter(item => {
            /** @type {Record} */
            const defs = this.getMetadata().get(['entityDefs', this.scope, 'fields', item]) || {};

            if (
                defs.disabled ||
                defs.exportDisabled ||
                defs.type === 'map' ||
                defs.utility
            ) {
				logger.debug(`getExportFieldsData(): defs → ${defs}`);
                return false
            }

            return true;
        });

        this.getLanguage().sortFieldList(this.scope, fieldList);

        fieldList.unshift('id');

        const fieldListTranslations = {};

        fieldList.forEach(item => {
            fieldListTranslations[item] = this.getLanguage().translate(item, 'fields', this.scope);
        });

        const setFieldList = this.model.get('fieldList') || [];
		logger.debug(`getExportFieldsData(): setFieldList → ${setFieldList}`);

        setFieldList.forEach(item => {
            if (~fieldList.indexOf(item)) {
                return;
            }

            if (!~item.indexOf('_')) {
                return;
            }

            const arr = item.split('_');
			logger.debug(`getExportFieldsData(): arr → ${arr}`);

            fieldList.push(item);

            const foreignScope = this.getMetadata().get(['entityDefs', this.scope, 'links', arr[0], 'entity']);
			logger.debug(`getExportFieldsData(): foreignScope → ${foreignScope}`);

            if (!foreignScope) {
                return;
            }

            fieldListTranslations[item] = this.getLanguage().translate(arr[0], 'links', this.scope) + '.' +
                this.getLanguage().translate(arr[1], 'fields', foreignScope);
        });

		logger.debug('<<< Exiting getExportFieldsData()');
        return {
            list: fieldList,
            translations: fieldListTranslations,
        };
    }

    controlAllFields() {
		logger.debug('>>> Entering controlAllFields()');
        if (!this.model.get('exportAllFields')) {
            this.showField('fieldList');

            return;
        }

        this.hideField('fieldList');
		logger.debug('<<< Exiting controlAllFields()');
    }

    controlFormatField() {
		logger.debug('>>> Entering controlFormatField()');
        const format = this.model.get('format');

		logger.debug(`controlFormatField(): format → ${format}`);
        this.formatList
            .filter(item => item !== format)
            .forEach(format => {
                this.hidePanel(format);
            });

        this.formatList
            .filter(item => item === format)
            .forEach(format => {
                this.customParams[format].length ?
                    this.showPanel(format) :
                    this.hidePanel(format);
            });
			logger.debug('<<< Exiting controlFormatField()');
    }
}

export default ExportRecordView;
