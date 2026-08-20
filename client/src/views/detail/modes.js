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
		logger.debug(`>>> Entering constructor(options=${options})`);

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
		logger.debug(`<<< Exiting constructor(options=${options})`);
    }

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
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
		logger.debug(`>>> Entering changeMode(mode=${mode})`);
        this.mode = mode;

		logger.debug(`changeMode(mode=${mode}): mode → ${mode}`);
		logger.debug(`<<< Exiting changeMode(mode=${mode})`);
        return this.reRender();
    }

    /**
     * Hide a mode.
     *
     * @param {string} mode
     */
    async hideMode(mode) {
		logger.debug(`>>> Entering hideMode(mode=${mode})`);
        this.hiddenMap[mode] = true;

        await this.reRender();
		logger.debug(`<<< Exiting hideMode(mode=${mode})`);
    }

    /**
     * Show a mode.
     *
     * @param {string} mode
     */
    async showMode(mode) {
		logger.debug(`>>> Entering showMode(mode=${mode})`);
        delete this.hiddenMap[mode];

        await this.reRender();
		logger.debug(`<<< Exiting showMode(mode=${mode})`);
    }

    /**
     * Disable.
     *
     * @return {Promise}
     */
    disable() {
		logger.debug('>>> Entering disable()');
        this.disabled = true;

		logger.debug('<<< Exiting disable()');
        return this.reRender();
    }

    /**
     * Enable.
     *
     * @return {Promise}
     */
    enable() {
		logger.debug('>>> Entering enable()');
        this.disabled = false

		logger.debug('<<< Exiting enable()');
        return this.reRender();
    }
}

export default DetailModesView
