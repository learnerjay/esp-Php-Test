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

import type BaseRecordView from 'views/record/base';
const logger = console;

/**
 * Definitions.
 */
export interface Defs {
    /**
     * Fields.
     */
    fields?: Record<string, FieldDefs>;
    /**
     * Panels.
     */
    panels?: Record<string, PanelDefs>;
    /**
     * Options.
     */
    options?: Record<string, Record<string, any>[]>;
    /**
     * Cascading fields.
     */
    cascadingFields?: Record<string, CascadingFieldDefs>;
}

/**
 * Field definitions.
 */
interface FieldDefs {
    /**
     * Visibility conditions.
     */
    visible?: { conditionGroup: ConditionGroup; };
    /**
     * Requiring conditions.
     */
    required?: { conditionGroup: ConditionGroup; };
    /**
     * Read-only conditions.
     */
    readOnly?: { conditionGroup: ConditionGroup; };
    /**
     * Read-only saved conditions.
     */
    readOnlySaved?: { conditionGroup: ConditionGroup; };
    /**
     * Invalidity conditions.
     */
    invalid?: { conditionGroup: ConditionGroup; };
}

/**
 * Panel definitions.
 */
interface PanelDefs {
    /**
     * Visibility conditions.
     */
    visible?: {
        conditionGroup: ConditionGroup;
    };
    /**
     * Style condition.
     */
    styled?: {
        conditionGroup: ConditionGroup;
    };
}

interface CascadingFieldDefs {
    items?: {
        localField: string;
        foreignField: string;
        matchRequired: boolean;
    }[];
}

type ConditionGroup = Record<string, unknown>[];

import {inject} from 'di';
import FieldManager from 'field-manager';

/**
 * Dynamic logic. Handles form appearance and behavior depending on conditions.
 *
 * @internal Instantiated in advanced-pack.
 */
class DynamicLogic {

    private defs: Defs

    private recordView: BaseRecordView

    private readonly fieldTypeList: ('visible' | 'required' | 'readOnlySaved' | 'readOnly')[] = [
        'visible',
        'required',
        'readOnlySaved',
        'readOnly',
    ]

    private readonly panelTypeList: ('visible' | 'styled')[] = [
        'visible',
        'styled',
    ]

    private readonly cascadingClearDefs: Record<string, string[]>

    @inject(FieldManager)
    private fieldManager: FieldManager

    /**
     * @param  defs Definitions.
     * @param  recordView A record view.
     */
    constructor(defs: Defs, recordView: BaseRecordView) {
		logger.info(`>>> Entering constructor(defs=${defs},recordView=${recordView})`);
        this.defs = defs ?? {};
        this.recordView = recordView;
		logger.debug(`constructor(defs=${defs},recordView=${recordView}): defs → ${defs}`);
		logger.debug(`constructor(defs=${defs},recordView=${recordView}): this.defs → ${this.defs}`);

        this.cascadingClearDefs = this.buildCascadingClearDefs();
    }

    /**
     * Process.
     *
     * @param options Options.
     */
    process(options: {action?: string | 'ui'} = {}) {
		logger.info(`>>> Entering process(options=${options})`);
        const fields = this.defs.fields ?? {};

        Object.keys(fields).forEach(field => {
            const item = fields[field] || {};

            let readOnlyIsProcessed = false;
			logger.debug(`process(options=${options}): readOnlyIsProcessed → ${readOnlyIsProcessed}`);

            this.fieldTypeList.forEach(type => {
                if (!(type in item) || !item[type]) {
                    return;
                }

                const typeItem = item[type] || {} as {conditionGroup?: ConditionGroup};

                if (!typeItem.conditionGroup) {
                    return;
                }

                if (type === 'readOnlySaved') {
                    if (this.recordView.model.isNew()) {
                        return;
                    }

                    if (this.checkConditionGroupInternal(typeItem.conditionGroup, 'and', true)) {
                        this.makeFieldReadOnlyTrue(field);

                        readOnlyIsProcessed = true;
                    } else {
                        this.makeFieldReadOnlyFalse(field);
                    }

                    return
                }

                const result = this.checkConditionGroupInternal(typeItem.conditionGroup);

                if (type === 'required' && !readOnlyIsProcessed) {
                    result ?
                        this.makeFieldRequiredTrue(field) :
                        this.makeFieldRequiredFalse(field);

                    return;
                }

                if (type === 'readOnly') {
                    result ?
                        this.makeFieldReadOnlyTrue(field) :
                        this.makeFieldReadOnlyFalse(field);

                    return;
                }

                if (type === 'visible') {
                    result ?
                        this.makeFieldVisibleTrue(field) :
                        this.makeFieldVisibleFalse(field);
                }
            });
        });

        const panels = this.defs.panels ?? {};

        Object.keys(panels).forEach(panel => {
            this.panelTypeList.forEach(type => {
                this.processPanel(panel, type);
            });
        });

        const optionsDefs = this.defs.options ?? {};

        Object.keys(optionsDefs).forEach(field => {
            const itemList = optionsDefs[field];

            if (!optionsDefs[field]) {
                return;
            }

            let isMet = false;
			logger.debug(`process(options=${options}): isMet → ${isMet}`);

            for (const item of itemList) {
                if (this.checkConditionGroupInternal(item.conditionGroup)) {
                    this.setOptionList(field, item.optionList || []);

                    isMet = true;

                    break;
                }
            }

            if (!isMet) {
                this.resetOptionList(field);
            }
        });

        if (options.action === 'ui') {
            this.processCascadingClear();
			logger.info(`<<< Exiting process(options=${options})`);
        }
    }

    private buildCascadingClearDefs(): Record<string, string[]> {
		logger.info('>>> Entering buildCascadingClearDefs()');
        const fields = this.defs.cascadingFields ?? null;

        if (!fields || Object.keys(fields).length === 0) {
            return {};
        }

        const model = this.recordView.model;

        const map: Record<string, string[]> = {};

        for (const [field, defs] of Object.entries(fields)) {
            const items = defs?.items;

            if (!items || !items.length) {
                continue;
            }

            for (const item of items) {
                if (!item.matchRequired) {
                    continue;
                }

                const type = model.getFieldType(item.localField);
				logger.debug(`buildCascadingClearDefs(): type → ${type}`);

                const idAttribute = type === 'linkMultiple' ? item.localField + 'Ids' : item.localField + 'Id';
				logger.debug(`buildCascadingClearDefs(): idAttribute → ${idAttribute}`);

                map[idAttribute] ??= [];

                const attributeList = model.entityType ?
                    this.fieldManager.getEntityTypeFieldAttributeList(model.entityType, field) : [];

                map[idAttribute].push(...attributeList);
            }
        }

        for (const [attribute, a] of Object.entries(map)) {
            map[attribute] = a.filter((it, i) => a.indexOf(it) === i);
        }

		logger.info('<<< Exiting buildCascadingClearDefs()');
        return map;
    }

    private processCascadingClear() {
		logger.info('>>> Entering processCascadingClear()');
        const attributeList = Object.keys(this.cascadingClearDefs);
        const model = this.recordView.model;
		logger.debug(`processCascadingClear(): attributeList → ${attributeList}`);
		logger.debug(`processCascadingClear(): model → ${model}`);

        const fieldsToUnset = [];

        for (const attribute of attributeList) {
            if (model.hasChanged(attribute)) {
                fieldsToUnset.push(...this.cascadingClearDefs[attribute]);
            }
        }

        if (!fieldsToUnset.length) {
            return;
        }

        const map = fieldsToUnset.reduce((p, it) => {
            p[it] = null;

		logger.debug(`processCascadingClear(): map → ${map}`);
            return p;
        }, {} as any)

        setTimeout(() => {
            model.setMultiple(map)
        }, 0)
		logger.info('<<< Exiting processCascadingClear()');
    }

    /**
     * @param panel A panel name.
     * @param type A type.
     */
    private processPanel(panel: string, type: 'visible' | 'styled') {
		logger.info(`>>> Entering processPanel(panel=${panel},type=${type})`);
        const panels = this.defs.panels ?? {};
        const item = (panels[panel] || {});
		logger.debug(`processPanel(panel=${panel},type=${type}): item → ${item}`);

        if (!(type in item)) {
            return;
        }

        const typeItem = (item[type] ?? {}) as {conditionGroup?: ConditionGroup};
		logger.debug(`processPanel(panel=${panel},type=${type}): typeItem → ${typeItem}`);

        if (!typeItem.conditionGroup) {
            return;
        }

        const result = this.checkConditionGroupInternal(typeItem.conditionGroup);
		logger.debug(`processPanel(panel=${panel},type=${type}): result → ${result}`);

        if (type === 'visible') {
            result ?
                this.makePanelVisibleTrue(panel) :
                this.makePanelVisibleFalse(panel);
        } if (type === 'styled') {
            result ?
                this.makePanelStyledTrue(panel) :
                this.makePanelStyledFalse(panel);
        }
		logger.info(`<<< Exiting processPanel(panel=${panel},type=${type})`);
    }

    /**
     * Check a condition group.
     *
     * @param data A condition group.
     * @returns {boolean}
     */
    checkConditionGroup(data: ConditionGroup): boolean {
		logger.info(`>>> Entering checkConditionGroup(data=${data})`);
		logger.info(`<<< Exiting checkConditionGroup(data=${data})`);
        return this.checkConditionGroupInternal(data);
    }

    private checkConditionGroupInternal(
        data: ConditionGroup,
        type: 'and' | 'or' | 'not' = 'and',
        preSave: boolean = false,
    ): boolean {

        type = type || 'and';

		logger.debug(`checkConditionGroupInternal(data=${data},type=${type},preSave=${preSave}): type → ${type}`);
        let list: Defs[];
        let result = false;

        if (type === 'and') {
            list = data || [];

            result = true;

            for (const it of list) {
                if (!this.checkCondition(it, preSave)) {
                    result = false;

                    break;
                }
            }
        } else if (type === 'or') {
            list = data || [];

            for (const it of list) {
                if (this.checkCondition(it, preSave)) {
                    result = true;

                    break;
                }
            }
        } else if (type === 'not') {
            if (data) {
                result = !this.checkCondition(data, preSave);
            }
        }

		logger.debug(`checkConditionGroupInternal(data=${data},type=${type},preSave=${preSave}): result → ${result}`);
		logger.info(`<<< Exiting checkConditionGroupInternal(data=${data},type=${type},preSave=${preSave})`);
        return result;
    }

    private getAttributeValue(attribute: string, preSave: boolean): unknown | undefined {
		logger.info(`>>> Entering getAttributeValue(attribute=${attribute},preSave=${preSave})`);
        if (attribute.startsWith('$')) {
            if (attribute === '$user.id') {
                return this.recordView.getUser().id;
            }

            if (attribute === '$user.teamsIds') {
                return this.recordView.getUser().getTeamIdList();
            }
        }

        if (preSave) {
            return this.recordView.getPreSaveAttributes()[attribute];
        }

        if (!this.recordView.model.has(attribute)) {
            return undefined;
        }

		logger.info(`<<< Exiting getAttributeValue(attribute=${attribute},preSave=${preSave})`);
        return this.recordView.model.get(attribute);
    }

    private checkCondition(defs: Record<string, any>, preSave: boolean): boolean {
		logger.info(`>>> Entering checkCondition(defs=${defs},preSave=${preSave})`);
        defs = defs || {};

        const type = defs.type || 'equals';
		logger.debug(`checkCondition(defs=${defs},preSave=${preSave}): type → ${type}`);

        if (['or', 'and', 'not'].includes(type)) {
            return this.checkConditionGroupInternal(defs.value, type, preSave);
        }

        const attribute = defs.attribute;
        const value = defs.value;

        if (!attribute) {
            return false;
        }

        const setValue = this.getAttributeValue(attribute, preSave) as any;
		logger.debug(`checkCondition(defs=${defs},preSave=${preSave}): setValue → ${setValue}`);

        if (type === 'equals') {
            return setValue === value;
        }

        if (type === 'notEquals') {
            return setValue !== value;
        }

        if (type === 'isEmpty') {
            if (Array.isArray(setValue)) {
                return !setValue.length;
            }

            return setValue === null || (setValue === '') || typeof setValue === 'undefined';
        }

        if (type === 'isNotEmpty') {
            if (Array.isArray(setValue)) {
                return !!setValue.length;
            }

            return setValue !== null && (setValue !== '') && typeof setValue !== 'undefined';
        }

        if (type === 'isTrue') {
            return !!setValue;
        }

        if (type === 'isFalse') {
            return !setValue;
        }

        if (type === 'contains' || type === 'has') {
            if (!setValue || !hasIncludes(setValue)) {
                return false;
            }

            return setValue.includes(value);
        }

        if (type === 'notContains' || type === 'notHas') {
            if (!setValue || !hasIncludes(setValue)) {
                return true;
            }

            return !setValue.includes(value);
        }

        if (type === 'startsWith') {
            if (!setValue || !hasIndexOf(setValue)) {
                return false;
            }

            return setValue.indexOf(value) === 0;
        }

        if (type === 'endsWith') {
            if (!setValue || !hasIndexOf(setValue)) {
                return false;
            }

            return setValue.indexOf(value) === (setValue as any).length - value.length;
        }

        if (type === 'matches') {
            if (!setValue || typeof setValue !== 'string') {
                return false;
            }

            const match = /^\/(.*)\/([a-z]*)$/.exec(value);
			logger.debug(`checkCondition(defs=${defs},preSave=${preSave}): match → ${match}`);

            if (!match || match.length < 2) {
                return false;
            }

            return (new RegExp(match[1], match[2])).test(setValue);
        }

        if (type === 'greaterThan') {
            return setValue > value;
        }

        if (type === 'lessThan') {
            return setValue < value;
        }

        if (type === 'greaterThanOrEquals') {
            return setValue >= value;
        }

        if (type === 'lessThanOrEquals') {
            return setValue <= value;
        }

        if (type === 'in') {
            return !!~value.indexOf(setValue);
        }

        if (type === 'notIn') {
            return !~value.indexOf(setValue);
        }

        if (type === 'isToday') {
            const dateTime = this.recordView.getDateTime();
			logger.debug(`checkCondition(defs=${defs},preSave=${preSave}): dateTime → ${dateTime}`);

            if (!setValue || typeof setValue !== 'string') {
                return false;
            }

            if (setValue.length > 10) {
                return dateTime.toMoment(setValue).isSame(dateTime.getNowMoment(), 'day');
            }

            return dateTime.toMomentDate(setValue).isSame(dateTime.getNowMoment(), 'day');
        }

        if (type === 'inFuture') {
            const dateTime = this.recordView.getDateTime();

            if (!setValue || typeof setValue !== 'string') {
                return false;
            }

            if (setValue.length > 10) {
                return dateTime.toMoment(setValue).isAfter(dateTime.getNowMoment(), 'second');
            }

            return dateTime.toMomentDate(setValue).isAfter(dateTime.getNowMoment(), 'day');
        }

        if (type === 'inPast') {
            const dateTime = this.recordView.getDateTime();

            if (!setValue || typeof setValue !== 'string') {
                return false;
            }

            if (setValue.length > 10) {
                return dateTime.toMoment(setValue).isBefore(dateTime.getNowMoment(), 'second');
            }

            return dateTime.toMomentDate(setValue).isBefore(dateTime.getNowMoment(), 'day');
        }

		logger.info(`<<< Exiting checkCondition(defs=${defs},preSave=${preSave})`);
        return false;
    }

    private setOptionList(field: string, optionList: string[]) {
		logger.info(`>>> Entering setOptionList(field=${field},optionList=${optionList})`);
        this.recordView.setFieldOptionList(field, optionList);
		logger.info(`<<< Exiting setOptionList(field=${field},optionList=${optionList})`);
    }

    private resetOptionList(field: string) {
		logger.info(`>>> Entering resetOptionList(field=${field})`);
        this.recordView.resetFieldOptionList(field);
		logger.info(`<<< Exiting resetOptionList(field=${field})`);
    }

    private makeFieldVisibleTrue(field: string) {
		logger.info(`>>> Entering makeFieldVisibleTrue(field=${field})`);
        this.recordView.showField(field);
		logger.info(`<<< Exiting makeFieldVisibleTrue(field=${field})`);
    }

    private makeFieldVisibleFalse(field: string) {
		logger.info(`>>> Entering makeFieldVisibleFalse(field=${field})`);
        this.recordView.hideField(field);
		logger.info(`<<< Exiting makeFieldVisibleFalse(field=${field})`);
    }

    private makeFieldRequiredTrue(field: string) {
		logger.info(`>>> Entering makeFieldRequiredTrue(field=${field})`);
        this.recordView.setFieldRequired(field);
		logger.info(`<<< Exiting makeFieldRequiredTrue(field=${field})`);
    }

    private makeFieldRequiredFalse(field: string) {
		logger.info(`>>> Entering makeFieldRequiredFalse(field=${field})`);
        this.recordView.setFieldNotRequired(field);
		logger.info(`<<< Exiting makeFieldRequiredFalse(field=${field})`);
    }

    private makeFieldReadOnlyTrue(field: string) {
		logger.info(`>>> Entering makeFieldReadOnlyTrue(field=${field})`);
        this.recordView.setFieldReadOnly(field);
		logger.info(`<<< Exiting makeFieldReadOnlyTrue(field=${field})`);
    }

    private makeFieldReadOnlyFalse(field: string) {
		logger.info(`>>> Entering makeFieldReadOnlyFalse(field=${field})`);
        this.recordView.setFieldNotReadOnly(field);
		logger.info(`<<< Exiting makeFieldReadOnlyFalse(field=${field})`);
    }

    private makePanelVisibleTrue(panel: string) {
		logger.info(`>>> Entering makePanelVisibleTrue(panel=${panel})`);
        this.recordView.showPanel(panel, 'dynamicLogic');
		logger.info(`<<< Exiting makePanelVisibleTrue(panel=${panel})`);
    }

    private makePanelVisibleFalse(panel: string) {
		logger.info(`>>> Entering makePanelVisibleFalse(panel=${panel})`);
        this.recordView.hidePanel(panel, false, 'dynamicLogic');
		logger.info(`<<< Exiting makePanelVisibleFalse(panel=${panel})`);
    }

    private makePanelStyledTrue(panel: string) {
		logger.info(`>>> Entering makePanelStyledTrue(panel=${panel})`);
        this.recordView.stylePanel(panel);
		logger.info(`<<< Exiting makePanelStyledTrue(panel=${panel})`);
    }

    private makePanelStyledFalse(panel: string) {
		logger.info(`>>> Entering makePanelStyledFalse(panel=${panel})`);
        this.recordView.unstylePanel(panel);
		logger.info(`<<< Exiting makePanelStyledFalse(panel=${panel})`);
    }

    /**
     * Add a panel-visible condition.
     *
     * @param name A panel name.
     * @param item Condition definitions.
     */
    addPanelVisibleCondition(name: string, item: {conditionGroup: ConditionGroup}) {
		logger.info(`>>> Entering addPanelVisibleCondition(name=${name},item=${item})`);
        this.defs.panels = this.defs.panels ?? {};
        this.defs.panels[name] = this.defs.panels[name] ?? {};

        this.defs.panels[name].visible = item;

        this.processPanel(name, 'visible');
		logger.info(`<<< Exiting addPanelVisibleCondition(name=${name},item=${item})`);
    }

    /**
     * Add a panel-styled condition.
     *
     * @param name A panel name.
     * @param item Condition definitions.
     */
    addPanelStyledCondition(name: string, item: {conditionGroup: ConditionGroup}) {
		logger.info(`>>> Entering addPanelStyledCondition(name=${name},item=${item})`);
        this.defs.panels = this.defs.panels ?? {};
        this.defs.panels[name] = this.defs.panels[name] ?? {};

        this.defs.panels[name].styled = item;

        this.processPanel(name, 'styled');
		logger.info(`<<< Exiting addPanelStyledCondition(name=${name},item=${item})`);
    }
}

export default DynamicLogic;

type HasIncludes = {
    includes(value: any): boolean;
};

function hasIncludes(item: any): item is HasIncludes {
	logger.info(`>>> Entering hasIncludes(item=${item})`);
	logger.info(`<<< Exiting hasIncludes(item=${item})`);
    return typeof item?.includes === 'function';
}

type HasIndexOf = {
    indexOf(value: any): number;
};

function hasIndexOf(item: any): item is HasIndexOf {
	logger.info(`>>> Entering hasIndexOf(item=${item})`);
	logger.info(`<<< Exiting hasIndexOf(item=${item})`);
    return typeof item?.indexOf === 'function';
}
