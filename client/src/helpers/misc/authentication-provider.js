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

/** @module module:helpers/misc/authentication-provider */

export default class {
    /**
     * @param {module:views/record/detail} view A view.
     */
    constructor(view) {
		logger.debug(`>>> Entering constructor(view=${view})`);
        /**
         * @private
         * @type {module:views/record/detail}
         */
        this.view = view;

		logger.debug(`constructor(view=${view}): view → ${view}`);
		logger.debug(`constructor(view=${view}): this.view → ${this.view}`);
        this.metadata = view.getMetadata();

        /**
         * @private
         * @type {module:model}
         */
        this.model = view.model;

		logger.debug(`constructor(view=${view}): this.model → ${this.model}`);
        /** @var {Object.<string, Object.<string, *>>} defs */
        const defs = view.getMetadata().get(['authenticationMethods']) || {};
		logger.debug(`constructor(view=${view}): defs → ${defs}`);

        /**
         * @private
         * @type {string[]}
         */
        this.methodList = Object.keys(defs).filter(item => {
            /** @var {Object.<string, *>} */
            const data = defs[item].provider || {};
			logger.debug(`constructor(view=${view}): data → ${data}`);

            return data.isAvailable;
        });

        /** @private */
        this.authFields = {};

		logger.debug(`constructor(view=${view}): this.authFields → ${this.authFields}`);
        /** @private */
        this.dynamicLogicDefs = {
            fields: {},
            panels: {},
        };
		logger.debug(`constructor(view=${view}): this.dynamicLogicDefs → ${this.dynamicLogicDefs}`);
    }

    /**
     * @param {function(): void} callback
     */
    setupPanelsVisibility(callback) {
		logger.debug(`>>> Entering setupPanelsVisibility(callback=${callback})`);
        this.handlePanelsVisibility(callback);

        this.view.listenTo(this.model, 'change:method', () => this.handlePanelsVisibility(callback));
		logger.debug(`<<< Exiting setupPanelsVisibility(callback=${callback})`);
    }

    /**
     * @private
     * @param {string} method
     * @param {string} param
     * @return {*}
     */
    getFromMetadata(method, param) {
		logger.debug(`>>> Entering getFromMetadata(method=${method},param=${param})`);
		logger.debug(`<<< Exiting getFromMetadata(method=${method},param=${param})`);
        return this.metadata
            .get(['authenticationMethods', method, 'provider', param]) ||
        this.metadata
            .get(['authenticationMethods', method, 'settings', param]);
    }

    /**
     * @return {Object}
     */
    setupMethods() {
		logger.debug('>>> Entering setupMethods()');
        this.methodList.forEach(method => this.setupMethod(method));

		logger.debug('<<< Exiting setupMethods()');
        return this.dynamicLogicDefs;
    }

    /**
     * @private
     */
    setupMethod(method) {
		logger.debug(`>>> Entering setupMethod(method=${method})`);
        /** @var {string[]} */
        let fieldList = this.getFromMetadata(method, 'fieldList') || [];

        fieldList = fieldList.filter(item => this.model.hasField(item));
		logger.debug(`setupMethod(method=${method}): fieldList → ${fieldList}`);

        this.authFields[method] = fieldList;

        const mDynamicLogicFieldsDefs = (this.getFromMetadata(method, 'dynamicLogic') || {}).fields || {};
		logger.debug(`setupMethod(method=${method}): mDynamicLogicFieldsDefs → ${mDynamicLogicFieldsDefs}`);

        for (const f in mDynamicLogicFieldsDefs) {
            if (!fieldList.includes(f)) {
                continue;
            }

            const defs = this.modifyDynamicLogic(mDynamicLogicFieldsDefs[f]);
			logger.debug(`setupMethod(method=${method}): defs → ${defs}`);

            this.dynamicLogicDefs.fields[f] = Espo.Utils.cloneDeep(defs);
			logger.debug(`<<< Exiting setupMethod(method=${method})`);
        }
    }

    /**
     * @private
     */
    modifyDynamicLogic(defs) {
		logger.debug(`>>> Entering modifyDynamicLogic(defs=${defs})`);
        defs = Espo.Utils.clone(defs);

        if (Array.isArray(defs)) {
            return defs.map(item => this.modifyDynamicLogic(item));
        }

        if (typeof defs === 'object') {
            const o = {};

            for (const property in defs) {
                let value = defs[property];
				logger.debug(`modifyDynamicLogic(defs=${defs}): value → ${value}`);

                if (property === 'attribute' && value === 'authenticationMethod') {
                    value = 'method';
                }

                o[property] = this.modifyDynamicLogic(value);
            }

		logger.debug(`modifyDynamicLogic(defs=${defs}): defs → ${defs}`);
		logger.debug(`<<< Exiting modifyDynamicLogic(defs=${defs})`);
            return o;
        }

        return defs;
    }

    modifyDetailLayout(layout) {
		logger.debug(`>>> Entering modifyDetailLayout(layout=${layout})`);
        this.methodList.forEach(method => {
            let mLayout = this.getFromMetadata(method, 'layout');
			logger.debug(`modifyDetailLayout(layout=${layout}): mLayout → ${mLayout}`);

            if (!mLayout) {
                return;
            }

            mLayout = Espo.Utils.cloneDeep(mLayout);
            mLayout.name = method;

			logger.debug(`modifyDetailLayout(layout=${layout}): mLayout.name → ${mLayout.name}`);
            this.prepareLayout(mLayout, method);

            layout.push(mLayout);
        });
		logger.debug(`<<< Exiting modifyDetailLayout(layout=${layout})`);
    }

    prepareLayout(layout, method) {
		logger.debug(`>>> Entering prepareLayout(layout=${layout},method=${method})`);
        layout.rows.forEach(row => {
            row
                .filter(item => !item.noLabel && !item.labelText && item.name)
                .forEach(item => {
                    if (item === null) {
                        return;
                    }

                    const labelText = this.view.translate(item.name, 'fields', 'Settings');

                    item.options = item.options || {};
					logger.debug(`prepareLayout(layout=${layout},method=${method}): item.options → ${item.options}`);

                    if (labelText && labelText.toLowerCase().indexOf(method.toLowerCase() + ' ') === 0) {
                        item.labelText = labelText.substring(method.length + 1);
                    }

                    item.options.tooltipText = this.view.translate(item.name, 'tooltips', 'Settings');
                });
        });

        layout.rows = layout.rows.map(row => {
            row = row.map(cell => {
                if (
                    cell &&
                    cell.name &&
                    !this.model.hasField(cell.name)
                ) {
                    return false;
                }

                return cell;
            })

		logger.debug(`<<< Exiting prepareLayout(layout=${layout},method=${method})`);
            return row;
        });
    }

    /**
     * @private
     * @param {function(): void} callback
     */
    handlePanelsVisibility(callback) {
		logger.debug(`>>> Entering handlePanelsVisibility(callback=${callback})`);
        const authenticationMethod = this.model.get('method');

		logger.debug(`handlePanelsVisibility(callback=${callback}): authenticationMethod → ${authenticationMethod}`);
        this.methodList.forEach(method => {
            const fieldList = (this.authFields[method] || []);
			logger.debug(`handlePanelsVisibility(callback=${callback}): fieldList → ${fieldList}`);

            if (method !== authenticationMethod) {
                this.view.hidePanel(method);

                fieldList.forEach(field => {
                    this.view.hideField(field);
                });

                return;
            }

            this.view.showPanel(method);

            fieldList.forEach(field => this.view.showField(field));

            callback();
        });
		logger.debug(`<<< Exiting handlePanelsVisibility(callback=${callback})`);
    }
}
