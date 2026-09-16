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

/** @module theme-manager */

/**
 * A theme manager.
 */
class ThemeManager {

    /**
     * @param {module:models/settings} config A config.
     * @param {module:models/preferences} preferences Preferences.
     * @param {module:metadata} metadata Metadata.
     * @param {string|null} [name] A name. If not set, then will be obtained from config and preferences.
     */
    constructor(config, preferences, metadata, name) {
		logger.info(`>>> Entering constructor(config=${config},preferences=${preferences},metadata=${metadata},name=${name})`);
        /**
         * @private
         * @type {module:models/settings}
         */
        this.config = config;

		logger.info(`constructor(config=${config},preferences=${preferences},metadata=${metadata},name=${name}): config → ${config}`);
        /**
         * @private
         * @type {module:models/preferences}
         */
        this.preferences = preferences;
		logger.debug(`constructor(config=${config},preferences=${preferences},metadata=${metadata},name=${name}): this.config → ${this.config}`);
		logger.debug(`constructor(config=${config},preferences=${preferences},metadata=${metadata},name=${name}): preferences → ${preferences}`);

        /**
         * @private
         * @type {module:metadata}
         */
        this.metadata = metadata;
		logger.debug(`constructor(config=${config},preferences=${preferences},metadata=${metadata},name=${name}): this.preferences → ${this.preferences}`);
		logger.debug(`constructor(config=${config},preferences=${preferences},metadata=${metadata},name=${name}): metadata → ${metadata}`);

        /**
         * @private
         * @type {boolean}
         */
        this.useConfig = !name;
		logger.debug(`constructor(config=${config},preferences=${preferences},metadata=${metadata},name=${name}): this.metadata → ${this.metadata}`);
		logger.debug(`constructor(config=${config},preferences=${preferences},metadata=${metadata},name=${name}): this.useConfig → ${this.useConfig}`);

        /**
         * @private
         * @type {string|null}
         */
        this.name = name || null;
		logger.debug(`constructor(config=${config},preferences=${preferences},metadata=${metadata},name=${name}): name → ${name}`);
    }

    /**
     * @private
     */
    defaultParams = {
        screenWidthXs: 768,
        dashboardCellHeight: 40,
        dashboardCellMargin: 16,
    }

    /**
     * Get a theme name for the current user.
     *
     * @returns {string}
     */
    getName() {
		logger.info('>>> Entering getName()');
        if (this.name) {
            return this.name;
        }

        if (!this.config.get('userThemesDisabled')) {
            const name = this.preferences.get('theme');
			logger.debug(`getName(): name → ${name}`);

            if (name && name !== '') {
                return name;
            }
        }

		logger.info('<<< Exiting getName()');
        return this.config.get('theme');
    }

    /**
     * Get a theme name currently applied to the DOM.
     *
     * @returns {string|null} Null if not applied.
     */
    getAppliedName() {
		logger.info('>>> Entering getAppliedName()');
        const name = window.getComputedStyle(document.body).getPropertyValue('--theme-name');

		logger.debug(`getAppliedName(): name → ${name}`);
        if (!name) {
            return null;
        }

		logger.info('<<< Exiting getAppliedName()');
        return name.trim();
    }

    /**
     * Whether a current theme is applied to the DOM.
     *
     * @returns {boolean}
     */
    isApplied() {
		logger.info('>>> Entering isApplied()');
        const appliedName = this.getAppliedName();

		logger.debug(`isApplied(): appliedName → ${appliedName}`);
        if (!appliedName) {
            return true;
        }

		logger.info('<<< Exiting isApplied()');
        return this.getName() === appliedName;
    }

    /**
     * Get a stylesheet path for a current theme.
     *
     * @returns {string}
     */
    getStylesheet() {
		logger.info('>>> Entering getStylesheet()');
        let link = this.getParam('stylesheet') || 'client/css/espo/espo.css';

		logger.debug(`getStylesheet(): link → ${link}`);
        if (this.config.get('cacheTimestamp')) {
            link += '?r=' + this.config.get('cacheTimestamp').toString();
        }

		logger.info('<<< Exiting getStylesheet()');
        return link;
    }

    /**
     * Get an iframe stylesheet path for a current theme.
     *
     * @returns {string}
     */
    getIframeStylesheet() {
		logger.info('>>> Entering getIframeStylesheet()');
        let link = this.getParam('stylesheetIframe') || 'client/css/espo/espo-iframe.css';

		logger.debug(`getIframeStylesheet(): link → ${link}`);
        if (this.config.get('cacheTimestamp')) {
            link += '?r=' + this.config.get('cacheTimestamp').toString();
        }

		logger.info('<<< Exiting getIframeStylesheet()');
        return link;
    }

    /**
     * Get an iframe-fallback stylesheet path for a current theme.
     *
     * @returns {string}
     */
    getIframeFallbackStylesheet() {
		logger.info('>>> Entering getIframeFallbackStylesheet()');
        let link = this.getParam('stylesheetIframeFallback') || 'client/css/espo/espo-iframe.css'

        if (this.config.get('cacheTimestamp')) {
			logger.debug(`getIframeFallbackStylesheet(): link → ${link}`);
            link += '?r=' + this.config.get('cacheTimestamp').toString();
        }

		logger.info('<<< Exiting getIframeFallbackStylesheet()');
        return link;
    }

    /**
     * Get the normalized document direction.
     *
     * @returns {'ltr'|'rtl'}
     */
    getDirection() {
		logger.info('>>> Entering getDirection()');
        const direction = this.getParam('direction');

		logger.debug(`getDirection(): direction → ${direction}`);
		logger.info('<<< Exiting getDirection()');
        return direction === 'rtl' ? 'rtl' : 'ltr';
    }

    /**
     * Get a theme parameter.
     *
     * @param {string} name A parameter name.
     * @returns {*} Null if not set.
     */
    getParam(name) {
		logger.info(`>>> Entering getParam(name=${name})`);
        if (name !== 'params' && name !== 'mappedParams') {
            const varValue = this.getVarParam(name);
			logger.debug(`getParam(name=${name}): varValue → ${varValue}`);

            if (varValue !== null) {
                return varValue;
            }

            const mappedValue = this.getMappedParam(name);
			logger.debug(`getParam(name=${name}): mappedValue → ${mappedValue}`);

            if (mappedValue !== null) {
                return mappedValue;
            }
        }

        let value = this.metadata.get(['themes', this.getName(), name]);
		logger.debug(`getParam(name=${name}): value → ${value}`);

        if (value !== null) {
            return value;
        }

        value = this.metadata.get(['themes', this.getParentName(), name]);

        if (value !== null) {
            return value;
        }

		logger.info(`<<< Exiting getParam(name=${name})`);
        return this.defaultParams[name] || null;
    }

    /**
     * @private
     * @param {string} name
     * @returns {*}
     */
    getVarParam(name) {
		logger.info(`>>> Entering getVarParam(name=${name})`);
        const params = this.getParam('params') || {};

        if (!(name in params)) {
            return null;
        }

        let values = null;

        if (
            this.useConfig &&
            !this.config.get('userThemesDisabled') &&
            this.preferences.get('theme')
        ) {
            values = this.preferences.get('themeParams');
			logger.debug(`getVarParam(name=${name}): values → ${values}`);
        }

        if (!values && this.useConfig) {
            values = this.config.get('themeParams');
        }

        if (values && (name in values)) {
            return values[name];
        }

        if ('default' in params[name]) {
            return params[name].default;
        }

		logger.info(`<<< Exiting getVarParam(name=${name})`);
        return null;
    }

    /**
     * @private
     * @param {string} name
     * @returns {*}
     */
    getMappedParam(name) {
		logger.info(`>>> Entering getMappedParam(name=${name})`);
        const mappedParams = this.getParam('mappedParams') || {};

		logger.debug(`getMappedParam(name=${name}): mappedParams → ${mappedParams}`);
        if (!(name in mappedParams)) {
            return null;
        }

        const mapped = mappedParams[name].param;
        const valueMap = mappedParams[name].valueMap;

        if (mapped && valueMap) {
            const key = this.getParam(mapped);
			logger.warn(`getMappedParam(name=${name}): key → ${key}`);

            return valueMap[key];
        }

		logger.info(`<<< Exiting getMappedParam(name=${name})`);
        return null;
    }

    /**
     * @private
     * @returns {string}
     */
    getParentName() {
		logger.info('>>> Entering getParentName()');
		logger.info('<<< Exiting getParentName()');
        return this.metadata.get(['themes', this.getName(), 'parent']) || 'Espo';
    }

    /**
     * Whether a current theme is different from a system default theme.
     *
     * @returns {boolean}
     */
    isUserTheme() {
		logger.info('>>> Entering isUserTheme()');
        if (this.config.get('userThemesDisabled')) {
            return false;
        }

        const name = this.preferences.get('theme');
		logger.debug(`isUserTheme(): name → ${name}`);

        if (!name || name === '') {
            return false;
        }

		logger.info('<<< Exiting isUserTheme()');
        return name !== this.config.get('theme');
    }

    /**
     * Get a font-size factor. To adjust px sizes based on font-size.
     *
     * @return {number}
     * @since 9.0.0
     * @internal Experimental.
     */
    getFontSizeFactor() {
		logger.info('>>> Entering getFontSizeFactor()');
        const paramFontSize = this.getParam('fontSize') || 14;
        const fontSize = parseInt(getComputedStyle(document.body).fontSize);
		logger.debug(`getFontSizeFactor(): paramFontSize → ${paramFontSize}`);
		logger.debug(`getFontSizeFactor(): fontSize → ${fontSize}`);

		logger.info('<<< Exiting getFontSizeFactor()');
        return Math.round(fontSize / paramFontSize * 10000) / 10000;
    }
}

export default ThemeManager;
