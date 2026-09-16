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
const logger = console;

class DetailModesView extends View {

    // language=Handlebars
    templateContent = `
        <div class="button-container clearfix">
            <div class="btn-group">
                {{#each modeDataList}}
                    <button
                        class="btn btn-text btn-xs-wide{{#if active}} active{{/if}}"
                        data-action="switchMode"
                        data-value="{{name}}"
                        {{#if ../disabled}}disabled="disabled"{{/if}}
                    >{{label}}</button>
                {{/each}}
            </div>
        </div>
    `

    /** @private */
    disabled = false

    /**
     * @param {{
     *     modeList: string[],
     *     mode: string,
     *     scope: string.
     * }} options
     */
    constructor(options) {
        super(options);
		logger.info(`>>> Entering constructor(options=${options})`);

        /** @private */
        this.modeList = options.modeList;
        /** @private */
        this.mode = options.mode;
		logger.debug(`constructor(options=${options}): this.modeList → ${this.modeList}`);
        /** @private */
        this.scope = options.scope;
		logger.debug(`constructor(options=${options}): this.mode → ${this.mode}`);
		logger.debug(`constructor(options=${options}): this.scope → ${this.scope}`);

        /**
         * @private
         * @type {Object.<string, boolean>}
         */
        this.hiddenMap = {};
		logger.debug(`constructor(options=${options}): this.hiddenMap → ${this.hiddenMap}`);
    }

    data() {
		logger.info('>>> Entering data()');
		logger.info('<<< Exiting data()');
        return {
            disabled: this.disabled,
            modeDataList: this.modeList
                .filter(mode => !this.hiddenMap[mode] || mode === this.mode)
                .map(mode => ({
                    name: mode,
                    active: mode === this.mode,
                    label: this.translate(mode, 'detailViewModes', this.scope),
                }))
        };
    }

    /**
     * Change mode.
     *
     * @param {string} mode
     * @return {Promise}
     */
    changeMode(mode) {
		logger.info(`>>> Entering changeMode(mode=${mode})`);
        this.mode = mode;

		logger.debug(`changeMode(mode=${mode}): mode → ${mode}`);
		logger.debug(`changeMode(mode=${mode}): this.mode → ${this.mode}`);
        return this.reRender();
    }

    /**
     * Hide a mode.
     *
     * @param {string} mode
     */
    async hideMode(mode) {
		logger.info(`>>> Entering hideMode(mode=${mode})`);
        this.hiddenMap[mode] = true;

        await this.reRender();
		logger.info(`<<< Exiting hideMode(mode=${mode})`);
    }

    /**
     * Show a mode.
     *
     * @param {string} mode
     */
    async showMode(mode) {
		logger.info(`>>> Entering showMode(mode=${mode})`);
        delete this.hiddenMap[mode];

        await this.reRender();
		logger.info(`<<< Exiting showMode(mode=${mode})`);
    }

    /**
     * Disable.
     *
     * @return {Promise}
     */
    disable() {
		logger.info('>>> Entering disable()');
        this.disabled = true;

		logger.debug(`disable(): this.disabled → ${this.disabled}`);
        return this.reRender();
    }

    /**
     * Enable.
     *
     * @return {Promise}
     */
    enable() {
		logger.info('>>> Entering enable()');
        this.disabled = false

		logger.info('<<< Exiting enable()');
        return this.reRender();
    }
}

export default DetailModesView
