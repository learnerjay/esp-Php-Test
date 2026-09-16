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

import EnumFieldView from 'views/fields/enum';
import ThemeManager from 'theme-manager';
import Select from 'ui/select';
const logger = console;

export default class ThemeSettingsFieldView extends EnumFieldView {

    // language=Handlebars
    editTemplateContent = `
        <div>
            <div>
                <select data-name="{{name}}" class="form-control main-element">
                    {{options
                        params.options value
                        scope=scope
                        field=name
                        translatedOptions=translatedOptions
                        includeMissingOption=true
                        styleMap=params.style
                    }}
                </select>
            </div>
        </div>
        <div class="grid-auto-fit-xxs">
            {{#if navbarOptionList.length}}
            <div>
                <select data-name="themeNavbar" class="form-control">
                    {{options navbarOptionList navbar translatedOptions=navbarTranslatedOptions}}
                </select>
            </div>
            {{/if}}
            {{#if directionOptionList.length}}
            <div>
                <select data-name="themeDirection" class="form-control">
                    {{options directionOptionList direction translatedOptions=directionTranslatedOptions}}
                </select>
            </div>
            {{/if}}
        </div>
    `

    data() {
		logger.info('>>> Entering data()');
        const data = super.data();

        data.navbarOptionList = this.getNavbarOptionList();
        data.navbar = this.getNavbarValue() || this.getDefaultNavbar();

        data.navbarTranslatedOptions = {};
        data.navbarOptionList.forEach(item => {
            data.navbarTranslatedOptions[item] = this.translate(item, 'themeNavbars');
        });

        data.directionOptionList = this.getDirectionOptionList();
        data.direction = this.getDirectionValue() || this.getDefaultDirection();

        data.directionTranslatedOptions = {};
        data.directionOptionList.forEach(item => {
            data.directionTranslatedOptions[item] = this.translate(item, 'themeDirections');
        });

		logger.info('<<< Exiting data()');
        return data;
    }

    setup () {
		logger.info('>>> Entering setup()');
        super.setup();

        this.initThemeManager();

        this.model.on('change:theme', (m, v, o) => {
            this.initThemeManager()

            if (o.ui) {
				logger.info('<<< Exiting setup()');
                this.reRender()
                    .then(() => Select.focus(this.$element, {noTrigger: true}));
            }
        })
    }

    afterRenderEdit() {
		logger.info('>>> Entering afterRenderEdit()');
        this.$navbar = this.$el.find('[data-name="themeNavbar"]');
        this.$direction = this.$el.find('[data-name="themeDirection"]');

        this.$navbar.on('change', () => this.trigger('change'));
        this.$direction.on('change', () => this.trigger('change'));

        Select.init(this.$navbar);
        Select.init(this.$direction);
		logger.info('<<< Exiting afterRenderEdit()');
    }

    /**
     * @protected
     * @return {string}
     */
    getNavbarValue() {
		logger.info('>>> Entering getNavbarValue()');
        const params = this.model.get('themeParams') || {};

		logger.info('<<< Exiting getNavbarValue()');
        return params.navbar;
    }

    /**
     * @protected
     * @return {Record|null}
     */
    getNavbarDefs() {
		logger.info('>>> Entering getNavbarDefs()');
        if (!this.themeManager) {
            return null;
        }

        const params = this.themeManager.getParam('params');

        if (!params || !params.navbar) {
            return null;
        }

		logger.info('<<< Exiting getNavbarDefs()');
        return Espo.Utils.cloneDeep(params.navbar);
    }

    /**
     * @private
     * @return {string[]}
     */
    getNavbarOptionList() {
		logger.info('>>> Entering getNavbarOptionList()');
        const defs = this.getNavbarDefs();

		logger.debug(`getNavbarOptionList(): defs → ${defs}`);
        if (!defs) {
            return [];
        }

        const optionList = defs.options || [];

        if (!optionList.length || optionList.length === 1) {
            return [];
        }

		logger.info('<<< Exiting getNavbarOptionList()');
        return optionList;
    }

    /**
     * @protected
     * @return {string|null}
     */
    getDefaultNavbar() {
		logger.info('>>> Entering getDefaultNavbar()');
        const defs = this.getNavbarDefs() || {};

		logger.debug(`getDefaultNavbar(): defs → ${defs}`);
		logger.info('<<< Exiting getDefaultNavbar()');
        return defs.default || null;
    }

    /**
     * @protected
     * @return {string}
     */
    getDirectionValue() {
		logger.info('>>> Entering getDirectionValue()');
        const params = this.model.get('themeParams') || {};

		logger.info('<<< Exiting getDirectionValue()');
        return params.direction;
    }

    /**
     * @protected
     * @return {Record|null}
     */
    getDirectionDefs() {
		logger.info('>>> Entering getDirectionDefs()');
        if (!this.themeManager) {
            return null;
        }

        const params = this.themeManager.getParam('params');

        if (!params || !params.direction) {
            return null;
        }

		logger.info('<<< Exiting getDirectionDefs()');
        return Espo.Utils.cloneDeep(params.direction);
    }

    /**
     * @private
     * @return {string[]}
     */
    getDirectionOptionList() {
		logger.info('>>> Entering getDirectionOptionList()');
        const defs = this.getDirectionDefs();

		logger.debug(`getDirectionOptionList(): defs → ${defs}`);
        if (!defs) {
            return [];
        }

        const optionList = defs.options || [];

        if (!optionList.length || optionList.length === 1) {
            return [];
        }

		logger.info('<<< Exiting getDirectionOptionList()');
        return optionList;
    }

    /**
     * @protected
     * @return {string|null}
     */
    getDefaultDirection() {
		logger.info('>>> Entering getDefaultDirection()');
        const defs = this.getDirectionDefs() || {};

		logger.debug(`getDefaultDirection(): defs → ${defs}`);
		logger.info('<<< Exiting getDefaultDirection()');
        return defs.default || null;
    }

    /**
     * @private
     */
    initThemeManager() {
		logger.info('>>> Entering initThemeManager()');
        const theme = this.model.get('theme');

		logger.debug(`initThemeManager(): theme → ${theme}`);
        if (!theme) {
            this.themeManager = null;

			logger.debug(`initThemeManager(): this.themeManager → ${this.themeManager}`);
			logger.info('<<< Exiting initThemeManager()');
            return;
        }

        this.themeManager = new ThemeManager(
            this.getConfig(),
            this.getPreferences(),
            this.getMetadata(),
            theme
        );
    }

    getAttributeList() {
		logger.info('>>> Entering getAttributeList()');
		logger.info('<<< Exiting getAttributeList()');
        return [this.name, 'themeParams'];
    }

    setupOptions() {
		logger.info('>>> Entering setupOptions()');
        this.params.options = Object.keys(this.getMetadata().get('themes') || {})
            .sort(
                (v1, v2) => this.translate(v1, 'theme').localeCompare(this.translate(v2, 'theme'))
            );
			logger.info('<<< Exiting setupOptions()');
    }

    fetch() {
		logger.info('>>> Entering fetch()');
        const data = super.fetch();

		const _start_fetch_264 = Date.now();
        const params = {};

        if (this.$navbar.length) {
            params.navbar = this.$navbar.val();
        }

        if (this.$direction.length) {
            params.direction = this.$direction.val();
        }

        data.themeParams = params;

		logger.debug(`fetch(): API call took ${Date.now() - _start_fetch_264} ms`);
		logger.info('<<< Exiting fetch()');
        return data;
    }
}
