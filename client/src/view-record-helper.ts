const logger = console;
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

/** @module view-record-helper */

import {Events} from 'bullbone';

export default class ViewRecordHelper {

    private state: {isChanged: boolean}

    private readonly fieldStateMap: Record<string, Record<string, any>>
    private readonly panelStateMap: Record<string, Record<string, any>>
    private readonly hiddenFields: Record<string, boolean>
    private readonly hiddenPanels: Record<string, boolean>
    private readonly fieldOptionListMap: Record<string, string[]>

    /**
     * @param [defaultFieldStates] Default field states.
     * @param [defaultPanelStates] Default panel states.
     */
    constructor(
        private defaultFieldStates: Record<string, any> = {},
        private defaultPanelStates: Record<string, any> = {},
    ) {
        this.fieldStateMap = {};
        this.panelStateMap = {};
        this.hiddenFields = {};
        this.hiddenPanels = {};
        this.fieldOptionListMap = {};

        this.state = {
            isChanged: false,
        };
    }

    /**
     * Get hidden fields.
     */
    getHiddenFields(): Record<string, boolean> {
		logger.info('>>> Entering getHiddenFields()');
		logger.info('<<< Exiting getHiddenFields()');
        return this.hiddenFields;
    }

    /**
     * Get hidden panels.
     */
    getHiddenPanels(): Record<string, boolean> {
		logger.info('>>> Entering getHiddenPanels()');
		logger.info('<<< Exiting getHiddenPanels()');
        return this.hiddenPanels;
    }

    /**
     * Set a field-state parameter.
     *
     * @param field A field name.
     * @param name A parameter.
     * @param value A value.
     */
    setFieldStateParam(field: string, name: string | 'hidden', value: unknown) {
		logger.info(`>>> Entering setFieldStateParam(field=${field},name=${name},value=${value})`);
        switch (name) {
            case 'hidden':
                if (value) {
                    this.hiddenFields[field] = true;
                } else {
                    delete this.hiddenFields[field];
                }

                break;
        }

        this.fieldStateMap[field] = this.fieldStateMap[field] || {};
        this.fieldStateMap[field][name] = value;

        this.trigger('field-change');
		logger.info(`<<< Exiting setFieldStateParam(field=${field},name=${name},value=${value})`);
    }

    /**
     * Get a field-state parameter.
     *
     * @param field A field name.
     * @param name A parameter.
     * @returns A value.
     */
    getFieldStateParam(field: string, name: string): unknown {
		logger.info(`>>> Entering getFieldStateParam(field=${field},name=${name})`);
        if (field in this.fieldStateMap) {
            if (name in this.fieldStateMap[field]) {
                return this.fieldStateMap[field][name];
            }
        }

        if (name in this.defaultFieldStates) {
            return this.defaultFieldStates[name];
        }

		logger.info(`<<< Exiting getFieldStateParam(field=${field},name=${name})`);
        return null;
    }

    /**
     * Set a panel-state parameter.
     *
     * @param {string} panel A panel name.
     * @param {string|'hidden'} name A parameter.
     * @param {*} value A value.
     */
    setPanelStateParam(panel: string, name: string | 'hidden', value: unknown) {
		logger.info(`>>> Entering setPanelStateParam(panel=${panel},name=${name},value=${value})`);
        switch (name) {
            case 'hidden':
                if (value) {
                    this.hiddenPanels[panel] = true;
                } else {
                    delete this.hiddenPanels[panel];
                }

                break;
        }

        this.panelStateMap[panel] = this.panelStateMap[panel] || {};
        this.panelStateMap[panel][name] = value;
		logger.info(`<<< Exiting setPanelStateParam(panel=${panel},name=${name},value=${value})`);
    }

    /**
     * Get a panel-state parameter.
     *
     * @param panel A panel name.
     * @param name A parameter.
     * @returns A value.
     */
    getPanelStateParam(panel: string, name: string | 'hidden'): unknown {
		logger.info(`>>> Entering getPanelStateParam(panel=${panel},name=${name})`);
        if (panel in this.panelStateMap) {
            if (name in this.panelStateMap[panel]) {
                return this.panelStateMap[panel][name];
            }
        }

        if (name in this.defaultPanelStates) {
            return this.defaultPanelStates[name];
        }

		logger.info(`<<< Exiting getPanelStateParam(panel=${panel},name=${name})`);
        return null;
    }

    /**
     * Set a field option list.
     *
     * @param field A field name.
     * @param list An option list.
     */
    setFieldOptionList(field: string, list: string[]) {
		logger.info(`>>> Entering setFieldOptionList(field=${field},list=${list})`);
        this.fieldOptionListMap[field] = list;
		logger.info(`<<< Exiting setFieldOptionList(field=${field},list=${list})`);
    }

    /**
     * Clear a field option list.
     *
     * @param field A field name.
     */
    clearFieldOptionList(field: string) {
		logger.info(`>>> Entering clearFieldOptionList(field=${field})`);
        delete this.fieldOptionListMap[field];
		logger.info(`<<< Exiting clearFieldOptionList(field=${field})`);
    }

    /**
     * Get a field option list.
     *
     * @param field A field name.
     * @returns Null if not set.
     */
    getFieldOptionList(field: string): string[] | null {
		logger.info(`>>> Entering getFieldOptionList(field=${field})`);
		logger.info(`<<< Exiting getFieldOptionList(field=${field})`);
        return this.fieldOptionListMap[field] ?? null;
    }

    /**
     * Whether a field option list is set.
     *
     * @param field A field name.
     */
    hasFieldOptionList(field: string): boolean {
		logger.info(`>>> Entering hasFieldOptionList(field=${field})`);
		logger.info(`<<< Exiting hasFieldOptionList(field=${field})`);
        return (field in this.fieldOptionListMap);
    }

    /**
     * Is changed.
     *
     * @since 9.2.0
     */
    isChanged(): boolean {
		logger.info('>>> Entering isChanged()');
		logger.info('<<< Exiting isChanged()');
        return this.state.isChanged;
    }

    /**
     * Set is changed.
     *
     * @param isChanged
     * @since 9.2.0
     */
    setIsChanged(isChanged: boolean) {
		logger.info(`>>> Entering setIsChanged(isChanged=${isChanged})`);
        this.state.isChanged = isChanged;
		logger.info(`<<< Exiting setIsChanged(isChanged=${isChanged})`);
    }

    /**
     * Subscribe to an event.
     *
     * @param {string} name An event.
     * @param {function(...any)} callback A callback.
     */
    on(name: string, callback: (...args: unknown[]) => any): this {
        Events.on.call(this, name, callback, arguments[2]);

        return this;
    }

    /**
     * Subscribe to an event. Fired once.
     *
     * @param {string} name An event.
     * @param {function(...any)} callback A callback.
     */
    once(name: string, callback: (...args: unknown[]) => void): this {
        Events.once.call(this, name, callback, arguments[2]);

        return this;
    }

    /**
     * Unsubscribe from an event or all events.
     *
     * @param {string} [name] From a specific event.
     * @param {function()} [callback] From a specific callback.
     */
    off(name?: string, callback?: (...args: unknown[]) => void): this {
        Events.off.call(this, name, callback, arguments[2]);

        return this;
    }

    /**
     * Subscribe to an event of other object.
     *
     * @param {Object} other What to listen.
     * @param {string} name An event.
     * @param callback A callback.
     */
    listenTo(other: object, name: string, callback: (...args: unknown[]) => void): this {
        Events.listenTo.call(this, other, name, callback);

        return this;
    }

    /**
     * Subscribe to an event of other object. Fired once. Will be automatically unsubscribed on view removal.
     *
     * @param {Object} other What to listen.
     * @param {string} name An event.
     * @param {function()} callback A callback.
     */
    listenToOnce(other: object, name: string, callback: (...args: unknown[]) => void): this {
        Events.listenToOnce.call(this, other, name, callback);

        return this;
    }

    /**
     * Stop listening to other object. No arguments will remove all listeners.
     *
     * @param {Object} [other] To remove listeners to a specific object.
     * @param {string} [name] To remove listeners to a specific event.
     * @param {function()} [callback] To remove listeners to a specific callback.
     */
    stopListening(other?: object, name?: string, callback?: (...args: unknown[]) => any): this {
        Events.stopListening.call(this, other, name, callback);

        return this;
    }

    /**
     * Trigger an event.
     *
     * @param {string} name An event.
     * @param {...*} parameters Arguments.
     */
    trigger(name: string, ...parameters: any[]): this {
		logger.info(`>>> Entering trigger(name=${name},parameters=${parameters})`);
        Events.trigger.call(this, name, ...parameters);

		logger.info(`<<< Exiting trigger(name=${name},parameters=${parameters})`);
        return this;
    }
}
