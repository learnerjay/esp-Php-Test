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

class EntityManagerEditView extends View {

    template = 'admin/entity-manager/edit'

    /**
     * @type {{
     *     string: {
     *         fieldDefs: Object.<string, *>,
     *         location?: string,
     *         groupIndex?: number,
     *     }
     * }}
     */
    additionalParams
    defaultParamLocation = 'scopes'

    /**
     * @private
     * @type {string[]}
     */
    enumFieldList

    /**
     * @private
     * @type {string|null}
     */
    scope

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            isNew: this.isNew,
            scope: this.scope,
        };
    }

    setupData() {
		logger.debug('>>> Entering setupData()');
        const scope = this.scope;
        const templateType = this.getMetadata().get(['scopes', scope, 'type']) || null;
		logger.debug(`setupData(): templateType → ${templateType}`);

        this.hasStreamField = true;

		logger.debug(`setupData(): this.hasStreamField → ${this.hasStreamField}`);
        if (scope) {
            this.hasStreamField = (
                this.getMetadata().get(['scopes', scope, 'customizable']) &&
                this.getMetadata().get(['scopes', scope, 'object'])
            ) || false;
        }

        if (scope === 'User') {
            this.hasStreamField = false;
        }

        this.hasColorField = !this.getConfig().get('scopeColorsDisabled');

        if (scope) {
            this.setupAdditionalParams(templateType, scope);
            this.setupModelValues(scope);

            /** @type {Record.<string, Record>} */
            const fieldDefs = this.getMetadata().get(`entityDefs.${scope}.fields`) || {};
			logger.debug(`setupData(): fieldDefs → ${fieldDefs}`);

            this.orderableFieldList = Object.keys(fieldDefs)
                .filter(item => {
                    if (!this.getFieldManager().isEntityTypeFieldAvailable(scope, item)) {
                        return false;
                    }

                    if (fieldDefs[item].orderDisabled) {
                        return false;
                    }

                    return true;
                })
                .sort((v1, v2) => {
                    return this.translate(v1, 'fields', scope)
                        .localeCompare(this.translate(v2, 'fields', scope));
                });

            this.sortByTranslation = {};

			logger.debug(`setupData(): this.sortByTranslation → ${this.sortByTranslation}`);
            this.orderableFieldList.forEach(item => {
                this.sortByTranslation[item] = this.translate(item, 'fields', scope);
            });

            this.filtersOptionList = this.getTextFiltersOptionList(scope);

            this.textFilterFieldsTranslation = {};

			logger.debug(`setupData(): this.textFilterFieldsTranslation → ${this.textFilterFieldsTranslation}`);
            this.filtersOptionList.forEach(item => {
                if (~item.indexOf('.')) {
                    const link = item.split('.')[0];
					logger.debug(`setupData(): link → ${link}`);
                    const foreignField = item.split('.')[1];
					logger.debug(`setupData(): foreignField → ${foreignField}`);

                    const foreignEntityType = this.getMetadata()
                        .get(['entityDefs', scope, 'links', link, 'entity']);

					logger.debug(`setupData(): foreignEntityType → ${foreignEntityType}`);
                    this.textFilterFieldsTranslation[item] =
                        this.translate(link, 'links', scope) + ' . ' +
                        this.translate(foreignField, 'fields', foreignEntityType);

                    return;
                }

                this.textFilterFieldsTranslation[item] = this.translate(item, 'fields', scope);
            });

            this.enumFieldList = Object.keys(fieldDefs)
                .filter(item => {
                    if (
                        fieldDefs[item].disabled ||
                        fieldDefs[item].utility ||
                        (fieldDefs[item].directAccessDisabled && !fieldDefs[item].directUpdateEnabled) ||
                        fieldDefs[item].directUpdateDisabled
                    ) {
                        return false;
                    }

                    if (fieldDefs[item].type === 'enum') {
                        return true;
                    }

                    return false;
                })
                .sort((v1, v2) => {
                    return this.translate(v1, 'fields', scope)
                        .localeCompare(this.translate(v2, 'fields', scope));
                });

            this.translatedStatusFields = {};

			logger.debug(`setupData(): this.translatedStatusFields → ${this.translatedStatusFields}`);
            this.enumFieldList.forEach(item => {
                this.translatedStatusFields[item] = this.translate(item, 'fields', scope);
            });

            this.enumFieldList.unshift('');

            this.translatedStatusFields[''] = '-' + this.translate('None') + '-';

            this.statusOptionList = [];
            this.translatedStatusOptions = {};
			logger.debug(`setupData(): this.statusOptionList → ${this.statusOptionList}`);
        }

		logger.debug(`setupData(): this.translatedStatusOptions → ${this.translatedStatusOptions}`);
        this.setupDetailLayout();
		logger.debug('<<< Exiting setupData()');
    }

    /**
     * @private
     */
    setupDetailLayout() {
		logger.debug('>>> Entering setupDetailLayout()');
        this.detailLayout = [
            {
                rows: [
                    [
                        {
                            name: 'name',
                        },
                        {
                            name: 'type',
                            options: {
                                tooltipText: this.translate('entityType', 'tooltips', 'EntityManager'),
                            }
                        },
                    ],
                    [
                        {
                            name: 'labelSingular',
                        },
                        {
                            name: 'labelPlural',
                        },
                    ],
                    [
                        {
                            name: 'iconClass',
                        },
                        {
                            name: 'color',
                        },
                    ],
                    [
                        {
                            name: 'disabled',
                        },
                        {
                            name: 'stream',
                        },
                    ],
                    [
                        {
                            name: 'sortBy',
                            options: {
                                translatedOptions: this.sortByTranslation,
                            },
                        },
                        {
                            name: 'sortDirection',
                        },
                    ],
                    [
                        {
                            name: 'textFilterFields',
                            options: {
                                translatedOptions: this.textFilterFieldsTranslation,
                            },
                        },
                        {
                            name: 'statusField',
                            options: {
                                translatedOptions: this.translatedStatusFields,
                            },
                        },
                    ],
                    [
                        {
                            name: 'fullTextSearch',
                        },
                        {
                            name: 'countDisabled',
                        },
                    ],
                    [
                        {
                            name: 'kanbanViewMode',
                        },
                        {
                            name: 'kanbanStatusIgnoreList',
                            options: {
                                translatedOptions: this.translatedStatusOptions,
                            },
                        },
                    ],
                ]
            },
        ];

        if (!this.scope) {
            return;
        }

        /** @var {string[][]}*/
        const groups = [];

        for (const [param, it] of Object.entries(this.additionalParams)) {
            const index = (it.groupIndex === undefined ? 9999 : it.groupIndex) + 100;

            if (groups[index] === undefined) {
                groups[index] = [];
            }

            groups[index] ??= [];
            groups[index].push(param);
        }

        const add = function (rows, list) {
			logger.debug(`>>> Entering add(rows=${rows},list=${list})`);
            list.forEach((param, i) => {
                if (i % 2 === 0) {
                    rows.push([]);
                }

                const row = rows[rows.length - 1];

                row.push({name: param});

                if (
                    i === list.length - 1 &&
                    row.length === 1
                ) {
                    row.push(false);
					logger.debug(`<<< Exiting add(rows=${rows},list=${list})`);
                }
            });
        };

        groups.forEach(paramList => {
            const rows = [];

            add(rows, paramList);

            if (rows.length) {
                this.detailLayout.push({rows: rows});
            }
        });
		logger.debug('<<< Exiting setupDetailLayout()');
    }

    /**
     * @private
     */
    setupModelValues() {
		logger.debug('>>> Entering setupModelValues()');
        const scope = this.scope;

        this.model.set('name', scope);
        this.model.set('labelSingular', this.translate(scope, 'scopeNames'));
        this.model.set('labelPlural', this.translate(scope, 'scopeNamesPlural'));
        this.model.set('type', this.getMetadata().get(`scopes.${scope}.type`) || '');
        this.model.set('stream', this.getMetadata().get(`scopes.${scope}.stream`) || false);
        this.model.set('disabled', this.getMetadata().get(`scopes.${scope}.disabled`) || false);

        this.model.set('sortBy', this.getMetadata().get(`entityDefs.${scope}.collection.orderBy`));
        this.model.set('sortDirection', this.getMetadata().get(`entityDefs.${scope}.collection.order`));

        this.model.set('textFilterFields',
            this.getMetadata().get(['entityDefs', scope, 'collection', 'textFilterFields']) || ['name']
        );

        this.model.set('fullTextSearch',
            this.getMetadata().get(['entityDefs', scope, 'collection', 'fullTextSearch']) || false
        );

        this.model.set('countDisabled',
            this.getMetadata().get(['entityDefs', scope, 'collection', 'countDisabled']) || false
        );

        this.model.set('statusField', this.getMetadata().get(`scopes.${scope}.statusField`) || null);

        if (this.hasColorField) {
            this.model.set('color', this.getMetadata().get(['clientDefs', scope, 'color']) || null);
        }

        this.model.set('iconClass', this.getMetadata().get(['clientDefs', scope, 'iconClass']) || null);

        this.model.set(
            'kanbanViewMode',
            this.getMetadata().get(['clientDefs', scope, 'kanbanViewMode']) || false
        );

        this.model.set(
            'kanbanStatusIgnoreList',
            this.getMetadata().get(['scopes', scope, 'kanbanStatusIgnoreList']) || []
        );

        for (const param in this.additionalParams) {
            /** @type {{fieldDefs: Object, location?: string, param?: string}} */
            const defs = this.additionalParams[param];
            const location = defs.location || this.defaultParamLocation;
            const defaultValue = defs.fieldDefs.type === 'bool' ? false : null;
			logger.debug(`setupModelValues(): defaultValue → ${defaultValue}`);
            const actualParam = defs.param || param;

            const value = this.getMetadata().get([location, scope, actualParam]) || defaultValue;
			logger.debug(`setupModelValues(): value → ${value}`);

            this.model.set(param, value);
			logger.debug('<<< Exiting setupModelValues()');
        }
    }

    /**
     * @private
     */
    setupAdditionalParams() {
		logger.debug('>>> Entering setupAdditionalParams()');
        const scope = this.scope;
        const templateType = this.getMetadata().get(`scopes.${this.scope}.type`) ?? null;
		logger.debug(`setupAdditionalParams(): templateType → ${templateType}`);

        const tKey = '@' + (templateType ?? '_');
		logger.debug(`setupAdditionalParams(): tKey → ${tKey}`);

        /** @var {Record.<string, *>} */
        const globalParams = Espo.Utils.cloneDeep(this.getMetadata().get('app.entityManagerParams.Global', {}));
		logger.debug(`setupAdditionalParams(): globalParams → ${globalParams}`);
        /** @var {Record.<string, *>} */
        const templateParams = Espo.Utils.cloneDeep(this.getMetadata().get(`app.entityManagerParams.${tKey}`, {}));
		logger.debug(`setupAdditionalParams(): templateParams → ${templateParams}`);
        /** @var {Record.<string, *>} */
        const scopeParams = Espo.Utils.cloneDeep(this.getMetadata().get(`app.entityManagerParams.${scope}`, {}));
		logger.debug(`setupAdditionalParams(): scopeParams → ${scopeParams}`);

        for (const [, it] of Object.entries(globalParams)) {
            it.groupIndex ??= -100;
        }

        for (const [, it] of Object.entries(templateParams)) {
            it.groupIndex ??= 50;
        }

        for (const [, it] of Object.entries(scopeParams)) {
            it.groupIndex ??= 100;
        }

        this.additionalParams = {...globalParams, ...templateParams, ...scopeParams};
		logger.debug(`setupAdditionalParams(): this.additionalParams → ${this.additionalParams}`);
    }

    setup() {
		logger.debug('>>> Entering setup()');
        const scope = this.scope = this.options.scope ?? null;
        this.isNew = !scope;
		logger.debug(`setup(): scope → ${scope}`);

        this.model = new Model();
		logger.debug(`setup(): this.isNew → ${this.isNew}`);
        this.model.name = 'EntityManager';

        if (!this.isNew) {
            this.isCustom = this.getMetadata().get(['scopes', scope, 'isCustom'])
        }

        if (
            this.scope &&
            (
                !this.getMetadata().get(`scopes.${scope}.customizable`) ||
                this.getMetadata().get(`scopes.${scope}.entityManager.edit`) === false
            )
        ) {
            throw new Espo.Exceptions.NotFound("The entity type is not customizable.");
        }

        this.setupData();
        this.setupDefs();

        this.model.fetchedAttributes = this.model.getClonedAttributes();

        this.createRecordView();
		logger.debug('<<< Exiting setup()');
    }

    setupDefs() {
		logger.debug('>>> Entering setupDefs()');
        const scope = this.scope;

        const typeList = (this.getMetadata().get('app.entityTemplateList') || ['Base'])
            .filter(it => !this.getMetadata().get(`app.entityTemplates.${it}.isNotCreatable`));

		logger.debug(`setupDefs(): typeList → ${typeList}`);
        const defs = {
            fields: {
                type: {
                    type: 'enum',
                    required: true,
                    options: typeList,
                    readOnly: scope !== null,
                    tooltip: true,
                },
                stream: {
                    type: 'bool',
                    required: true,
                    tooltip: true,
                },
                disabled: {
                    type: 'bool',
                    tooltip: true,
                },
                name: {
                    type: 'varchar',
                    required: true,
                    trim: true,
                    maxLength: 64,
                    readOnly: scope !== null,
                },
                labelSingular: {
                    type: 'varchar',
                    required: true,
                    trim: true,
                },
                labelPlural: {
                    type: 'varchar',
                    required: true,
                    trim: true,
                },
                color: {
                    type: 'varchar',
                    view: 'views/fields/colorpicker',
                },
                iconClass: {
                    type: 'varchar',
                    view: 'views/admin/entity-manager/fields/icon-class',
                },
                sortBy: {
                    type: 'enum',
                    options: this.orderableFieldList,
                },
                sortDirection: {
                    type: 'enum',
                    options: ['asc', 'desc'],
                },
                fullTextSearch: {
                    type: 'bool',
                    tooltip: true,
                },
                countDisabled: {
                    type: 'bool',
                    tooltip: true,
                },
                kanbanViewMode: {
                    type: 'bool',
                },
                textFilterFields: {
                    type: 'multiEnum',
                    options: this.filtersOptionList,
                    tooltip: true,
                },
                statusField: {
                    type: 'enum',
                    options: this.enumFieldList,
                    tooltip: true,
                },
                kanbanStatusIgnoreList: {
                    type: 'multiEnum',
                    options: this.statusOptionList,
                },
            },
        };

        if (this.getMetadata().get(['scopes', this.scope, 'statusFieldLocked'])) {
            defs.fields.statusField.readOnly = true;
        }

        for (const param in this.additionalParams) {
            defs.fields[param] = this.additionalParams[param].fieldDefs;
        }

        this.model.setDefs(defs);
		logger.debug('<<< Exiting setupDefs()');
    }

    createRecordView() {
		logger.debug('>>> Entering createRecordView()');
		logger.debug('<<< Exiting createRecordView()');
        return this.createView('record', 'views/admin/entity-manager/record/edit', {
            selector: '.record',
            model: this.model,
            detailLayout: this.detailLayout,
            isNew: this.isNew,
            hasColorField: this.hasColorField,
            hasStreamField: this.hasStreamField,
            isCustom: this.isCustom,
            subjectEntityType: this.scope,
            shortcutKeysEnabled: true,
        }).then(view => {
            this.listenTo(view, 'save', () => this.actionSave());
            this.listenTo(view, 'cancel', () => this.actionCancel());
            this.listenTo(view, 'reset-to-default', () => this.actionResetToDefault());
        });
    }

    hideField(name) {
		logger.debug(`>>> Entering hideField(name=${name})`);
        this.getRecordView().hideField(name);
		logger.debug(`<<< Exiting hideField(name=${name})`);
    }

    showField(name) {
		logger.debug(`>>> Entering showField(name=${name})`);
        this.getRecordView().showField(name);
		logger.debug(`<<< Exiting showField(name=${name})`);
    }

    toPlural(string) {
		logger.debug(`>>> Entering toPlural(string=${string})`);
        if (string.slice(-1) === 'y') {
            return string.substr(0, string.length - 1) + 'ies';
        }

        if (string.slice(-1) === 's') {
		logger.debug(`<<< Exiting toPlural(string=${string})`);
            return string + 'es';
        }

        return string + 's';
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        this.getFieldView('name').on('change', () => {
            let name = this.model.get('name');

            name = name.charAt(0).toUpperCase() + name.slice(1);
			logger.debug(`afterRender(): name → ${name}`);

            this.model.set('labelSingular', name);
            this.model.set('labelPlural', this.toPlural(name)) ;

            if (name) {
                name = name
                    .replace(/-/g, ' ')
                    .replace(/_/g, ' ')
                    .replace(/[^\w\s]/gi, '')
                    .replace(/ (.)/g, (match, g) => {
                        return g.toUpperCase();
                    })
                    .replace(' ', '');

                if (name.length) {
                    name = name.charAt(0).toUpperCase() + name.slice(1);
                }
            }

            this.model.set('name', name);
        });
		logger.debug('<<< Exiting afterRender()');
    }

    actionSave() {
		logger.debug('>>> Entering actionSave()');
        let fieldList = [
            'name',
            'type',
            'labelSingular',
            'labelPlural',
            'disabled',
            'statusField',
            'iconClass',
        ];

		logger.debug(`actionSave(): fieldList → ${fieldList}`);
        if (this.hasStreamField) {
            fieldList.push('stream');
        }

        if (this.scope) {
            fieldList.push('sortBy');
            fieldList.push('sortDirection');
            fieldList.push('kanbanViewMode');
            fieldList.push('kanbanStatusIgnoreList');

            fieldList = fieldList.concat((Object.keys(this.additionalParams)));
        }

        if (this.hasColorField) {
            fieldList.push('color');
        }

        const fetchedAttributes = Espo.Utils.cloneDeep(this.model.fetchedAttributes) || {};
		logger.debug(`actionSave(): fetchedAttributes → ${fetchedAttributes}`);

        let notValid = false;
		logger.debug(`actionSave(): notValid → ${notValid}`);

        fieldList.forEach(item => {
            if (!this.getFieldView(item)) {
                return;
            }

            if (this.getFieldView(item).mode !== 'edit') {
                return;
            }

            this.getFieldView(item).fetchToModel();
        });

        fieldList.forEach(item => {
            if (!this.getFieldView(item)) {
                return;
            }

            if (this.getFieldView(item).mode !== 'edit') {
                return;
            }

            notValid = this.getFieldView(item).validate() || notValid;
        });

        if (notValid) {
            return;
        }

        this.disableButtons();

        let url = 'EntityManager/action/createEntity';
		logger.debug(`actionSave(): url → ${url}`);

        if (this.scope) {
            url = 'EntityManager/action/updateEntity';
        }

        const name = this.model.get('name');
		logger.debug(`actionSave(): name → ${name}`);

        const data = {
            name: name,
            labelSingular: this.model.get('labelSingular'),
            labelPlural: this.model.get('labelPlural'),
            type: this.model.get('type'),
            stream: this.model.get('stream'),
            disabled: this.model.get('disabled'),
            textFilterFields: this.model.get('textFilterFields'),
            fullTextSearch: this.model.get('fullTextSearch'),
            countDisabled: this.model.get('countDisabled'),
            statusField: this.model.get('statusField'),
            iconClass: this.model.get('iconClass'),
        };

        if (this.hasColorField) {
            data.color = this.model.get('color') || null;
        }

        if (data.statusField === '') {
            data.statusField = null;
			logger.debug(`actionSave(): data.statusField → ${data.statusField}`);
        }

        if (this.scope) {
            data.sortBy = this.model.get('sortBy');
            data.sortDirection = this.model.get('sortDirection');
            data.kanbanViewMode = this.model.get('kanbanViewMode');
            data.kanbanStatusIgnoreList = this.model.get('kanbanStatusIgnoreList');

            for (const param in this.additionalParams) {
                const type = this.additionalParams[param].fieldDefs.type;

                this.getFieldManager().getAttributeList(type, param).forEach(attribute => {
                    data[attribute] = this.model.get(attribute);
                })
            }
        }

        if (!this.isNew) {
            if (this.model.fetchedAttributes.labelPlural === data.labelPlural) {
                delete data.labelPlural;
            }

            if (this.model.fetchedAttributes.labelSingular === data.labelSingular) {
                delete data.labelSingular;
            }
        }

        Espo.Ui.notify(this.translate('pleaseWait', 'messages'));

        Espo.Ajax.postRequest(url, data).then(/** Record */response => {
            this.model.fetchedAttributes = this.model.getClonedAttributes();

            this.scope ?
                Espo.Ui.success(this.translate('Saved')) :
                Espo.Ui.success(this.translate('entityCreated', 'messages', 'EntityManager'))

            this.getMetadata().loadSkipCache()
            .then(
                () => Promise.all([
                    this.getConfig().load(),
                    this.getLanguage().loadSkipCache(),
                ])
            )
            .then(() => {
                const rebuildRequired =
                    data.fullTextSearch && !fetchedAttributes.fullTextSearch;

                this.broadcastUpdate();

                if (rebuildRequired) {
                    this.createView('dialog', 'views/modal', {
                        templateContent:
                            "{{complexText viewObject.options.msg}}" +
                            "{{complexText viewObject.options.msgRebuild}}",
                        headerText: this.translate('rebuildRequired', 'strings', 'Admin'),
                        backdrop: 'static',
                        msg: this.translate('rebuildRequired', 'messages', 'Admin'),
                        msgRebuild: '```php rebuild.php```',
                        buttonList: [
                            {
                                name: 'close',
                                label: this.translate('Close'),
                            },
                        ],
                    })
                    .then(view => view.render());
                }

                this.enableButtons();

                this.getRecordView().setIsNotChanged();

                if (this.isNew) {
                    this.getRouter().navigate(`#Admin/entityManager/scope=${response.name}`, {trigger: true});
                }
            });
        })
        .catch(() => {
            this.enableButtons();
        });
		logger.debug('<<< Exiting actionSave()');
    }

    actionCancel() {
		logger.debug('>>> Entering actionCancel()');
        this.getRecordView().setConfirmLeaveOut(false);

        if (!this.isNew) {
            this.getRouter().navigate('#Admin/entityManager/scope=' + this.scope, {trigger: true});

            return;
        }

        this.getRouter().navigate('#Admin/entityManager', {trigger: true});
		logger.debug('<<< Exiting actionCancel()');
    }

    actionResetToDefault() {
		logger.debug('>>> Entering actionResetToDefault()');
        this.confirm(this.translate('confirmation', 'messages'), () => {
            Espo.Ui.notify(this.translate('pleaseWait', 'messages'));

            this.disableButtons();

            Espo.Ajax.postRequest('EntityManager/action/resetToDefault', {scope: this.scope})
                .then(() => {
                    this.getMetadata()
                        .loadSkipCache()
                        .then(() => this.getLanguage().loadSkipCache())
                        .then(() => {
                            this.setupData();

                            this.model.fetchedAttributes = this.model.getClonedAttributes();

                            Espo.Ui.success(this.translate('Done'));

                            this.enableButtons();
                            this.broadcastUpdate();

                            this.getRecordView().setIsNotChanged();
                        });
                });
        });
    }

    /**
     * @return {module:views/record/edit}
     */
    getRecordView() {
		logger.debug('>>> Entering getRecordView()');
		logger.debug('<<< Exiting getRecordView()');
        return this.getView('record');
    }

    getTextFiltersOptionList(scope) {
		logger.debug(`>>> Entering getTextFiltersOptionList(scope=${scope})`);
        const fieldDefs = this.getMetadata().get(['entityDefs', scope, 'fields']) || {};

		logger.debug(`getTextFiltersOptionList(scope=${scope}): fieldDefs → ${fieldDefs}`);
        const filtersOptionList = Object.keys(fieldDefs).filter(item => {
            const fieldType = fieldDefs[item].type;

            if (!this.getMetadata().get(['fields', fieldType, 'textFilter'])) {
                return false;
            }

            if (!this.getFieldManager().isEntityTypeFieldAvailable(scope, item)) {
                return false;
            }

            if (this.getMetadata().get(['entityDefs', scope, 'fields', item, 'textFilterDisabled'])) {
                return false;
            }

		logger.debug(`getTextFiltersOptionList(scope=${scope}): filtersOptionList → ${filtersOptionList}`);
            return true;
        });

        filtersOptionList.unshift('id');

        const linkList = Object.keys(this.getMetadata().get(['entityDefs', scope, 'links']) || {});
		logger.debug(`getTextFiltersOptionList(scope=${scope}): linkList → ${linkList}`);

        linkList.sort((v1, v2) => {
            return this.translate(v1, 'links', scope).localeCompare(this.translate(v2, 'links', scope));
        });

        linkList.forEach((link) => {
            const linkType = this.getMetadata().get(['entityDefs', scope, 'links', link, 'type']);
			logger.debug(`getTextFiltersOptionList(scope=${scope}): linkType → ${linkType}`);

            if (linkType !== 'belongsTo') {
                return;
            }

            const foreignEntityType = this.getMetadata().get(['entityDefs', scope, 'links', link, 'entity']);
			logger.debug(`getTextFiltersOptionList(scope=${scope}): foreignEntityType → ${foreignEntityType}`);

            if (!foreignEntityType) {
                return;
            }

            if (foreignEntityType === 'Attachment') {
                return;
            }

            const fields = this.getMetadata().get(['entityDefs', foreignEntityType, 'fields']) || {};
			logger.debug(`getTextFiltersOptionList(scope=${scope}): fields → ${fields}`);

            const fieldList = Object.keys(fields);
			logger.debug(`getTextFiltersOptionList(scope=${scope}): fieldList → ${fieldList}`);

            fieldList.sort((v1, v2) => {
                return this.translate(v1, 'fields', foreignEntityType)
                    .localeCompare(this.translate(v2, 'fields', foreignEntityType));
            });

            fieldList
                .filter(item => {
                    const fieldType = this.getMetadata()
                        .get(['entityDefs', foreignEntityType, 'fields', item, 'type']);

                    if (!this.getMetadata().get(['fields', fieldType, 'textFilter'])) {
                        return false;
                    }

                    if (!this.getMetadata().get(['fields', fieldType, 'textFilterForeign'])) {
                        return false;
                    }

                    if (!this.getFieldManager().isEntityTypeFieldAvailable(foreignEntityType, item)) {
                        return false;
                    }

                    if (
                        this.getMetadata()
                            .get(['entityDefs', foreignEntityType, 'fields', item, 'textFilterDisabled'])
                    ) {
                        return false;
                    }

                    if (
                        this.getMetadata()
                            .get(['entityDefs', foreignEntityType, 'fields', item, 'foreignAccessDisabled'])
                    ) {
                        return false;
                    }

                    return true;
                })
                .forEach((item) => {
                    filtersOptionList.push(`${link}.${item}`);
                });
        });

		logger.debug(`<<< Exiting getTextFiltersOptionList(scope=${scope})`);
        return filtersOptionList;
    }

    getFieldView(name) {
		logger.debug(`>>> Entering getFieldView(name=${name})`);
		logger.debug(`<<< Exiting getFieldView(name=${name})`);
        return this.getRecordView().getFieldView(name);
    }

    disableButtons() {
		logger.debug('>>> Entering disableButtons()');
        this.getRecordView().disableActionItems();
		logger.debug('<<< Exiting disableButtons()');
    }

    enableButtons() {
		logger.debug('>>> Entering enableButtons()');
        this.getRecordView().enableActionItems();
		logger.debug('<<< Exiting enableButtons()');
    }

    broadcastUpdate() {
		logger.debug('>>> Entering broadcastUpdate()');
        this.getHelper().broadcastChannel.postMessage('update:metadata');
        this.getHelper().broadcastChannel.postMessage('update:language');
        this.getHelper().broadcastChannel.postMessage('update:config');
		logger.debug('<<< Exiting broadcastUpdate()');
    }
}

export default EntityManagerEditView;
