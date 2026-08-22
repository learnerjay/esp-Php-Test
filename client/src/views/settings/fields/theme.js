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
		logger.debug('>>> Entering data()');
        const data = super.data();

        data.navbarOptionList = this.getNavbarOptionList();
        data.navbar = this.getNavbarValue() || this.getDefaultNavbar();

        data.navbarTranslatedOptions = {};
		logger.debug(`data(): data.navbarTranslatedOptions → ${data.navbarTranslatedOptions}`);
        data.navbarOptionList.forEach(item => {
            data.navbarTranslatedOptions[item] = this.translate(item, 'themeNavbars');
        });

        data.directionOptionList = this.getDirectionOptionList();
        data.direction = this.getDirectionValue() || this.getDefaultDirection();

        data.directionTranslatedOptions = {};
		logger.debug(`data(): data.directionTranslatedOptions → ${data.directionTranslatedOptions}`);
        data.directionOptionList.forEach(item => {
            data.directionTranslatedOptions[item] = this.translate(item, 'themeDirections');
        });

		logger.debug('<<< Exiting data()');
        return data;
    }

    setup () {
		logger.debug('>>> Entering setup()');
        super.setup();

        this.initThemeManager();

        this.model.on('change:theme', (m, v, o) => {
            this.initThemeManager()

            if (o.ui) {
				logger.debug('<<< Exiting setup()');
                this.reRender()
                    .then(() => Select.focus(this.$element, {noTrigger: true}));
            }
        })
    }

    afterRenderEdit() {
		logger.debug('>>> Entering afterRenderEdit()');
        this.$navbar = this.$el.find('[data-name="themeNavbar"]');
        this.$direction = this.$el.find('[data-name="themeDirection"]');

        this.$navbar.on('change', () => this.trigger('change'));
        this.$direction.on('change', () => this.trigger('change'));

        Select.init(this.$navbar);
        Select.init(this.$direction);
		logger.debug('<<< Exiting afterRenderEdit()');
    }

    /**
     * @protected
     * @return {string}
     */
    getNavbarValue() {
		logger.debug('>>> Entering getNavbarValue()');
        const params = this.model.get('themeParams') || {};

		logger.debug('<<< Exiting getNavbarValue()');
        return params.navbar;
    }

    /**
     * @protected
     * @return {Record|null}
     */
    getNavbarDefs() {
		logger.debug('>>> Entering getNavbarDefs()');
        if (!this.themeManager) {
            return null;
        }

        const params = this.themeManager.getParam('params');

        if (!params || !params.navbar) {
		logger.debug('<<< Exiting getNavbarDefs()');
            return null;
        }

        return Espo.Utils.cloneDeep(params.navbar);
    }

    /**
     * @private
     * @return {string[]}
     */
    getNavbarOptionList() {
		logger.debug('>>> Entering getNavbarOptionList()');
        const defs = this.getNavbarDefs();

		logger.debug(`getNavbarOptionList(): defs → ${defs}`);
        if (!defs) {
            return [];
        }

        const optionList = defs.options || [];

        if (!optionList.length || optionList.length === 1) {
		logger.debug('<<< Exiting getNavbarOptionList()');
            return [];
        }

        return optionList;
    }

    /**
     * @protected
     * @return {string|null}
     */
    getDefaultNavbar() {
		logger.debug('>>> Entering getDefaultNavbar()');
        const defs = this.getNavbarDefs() || {};

		logger.debug(`getDefaultNavbar(): defs → ${defs}`);
		logger.debug('<<< Exiting getDefaultNavbar()');
        return defs.default || null;
    }

    /**
     * @protected
     * @return {string}
     */
    getDirectionValue() {
		logger.debug('>>> Entering getDirectionValue()');
        const params = this.model.get('themeParams') || {};

		logger.debug('<<< Exiting getDirectionValue()');
        return params.direction;
    }

    /**
     * @protected
     * @return {Record|null}
     */
    getDirectionDefs() {
		logger.debug('>>> Entering getDirectionDefs()');
        if (!this.themeManager) {
            return null;
        }

        const params = this.themeManager.getParam('params');

        if (!params || !params.direction) {
		logger.debug('<<< Exiting getDirectionDefs()');
            return null;
        }

        return Espo.Utils.cloneDeep(params.direction);
    }

    /**
     * @private
     * @return {string[]}
     */
    getDirectionOptionList() {
		logger.debug('>>> Entering getDirectionOptionList()');
        const defs = this.getDirectionDefs();

		logger.debug(`getDirectionOptionList(): defs → ${defs}`);
        if (!defs) {
            return [];
        }

        const optionList = defs.options || [];

        if (!optionList.length || optionList.length === 1) {
		logger.debug('<<< Exiting getDirectionOptionList()');
            return [];
        }

        return optionList;
    }

    /**
     * @protected
     * @return {string|null}
     */
    getDefaultDirection() {
		logger.debug('>>> Entering getDefaultDirection()');
        const defs = this.getDirectionDefs() || {};

		logger.debug(`getDefaultDirection(): defs → ${defs}`);
		logger.debug('<<< Exiting getDefaultDirection()');
        return defs.default || null;
    }

    /**
     * @private
     */
    initThemeManager() {
		logger.debug('>>> Entering initThemeManager()');
        const theme = this.model.get('theme');

		logger.debug(`initThemeManager(): theme → ${theme}`);
        if (!theme) {
            this.themeManager = null;

			logger.debug('<<< Exiting initThemeManager()');
            return;
        }

        this.themeManager = new ThemeManager(
            this.getConfig(),
            this.getPreferences(),
            this.getMetadata(),
            theme
        );
		logger.debug(`initThemeManager(): this.themeManager → ${this.themeManager}`);
    }

    getAttributeList() {
		logger.debug('>>> Entering getAttributeList()');
		logger.debug('<<< Exiting getAttributeList()');
        return [this.name, 'themeParams'];
    }

    setupOptions() {
		logger.debug('>>> Entering setupOptions()');
        this.params.options = Object.keys(this.getMetadata().get('themes') || {})
            .sort(
                (v1, v2) => this.translate(v1, 'theme').localeCompare(this.translate(v2, 'theme'))
            );
			logger.debug('<<< Exiting setupOptions()');
    }

    fetch() {
		logger.debug('>>> Entering fetch()');
        const data = super.fetch();

		const _start_fetch = Date.now();
        const params = {};

        if (this.$navbar.length) {
            params.navbar = this.$navbar.val();
        }

        if (this.$direction.length) {
            params.direction = this.$direction.val();
        }

        data.themeParams = params;
		logger.debug(`fetch(): data.themeParams → ${data.themeParams}`);
		logger.info(`fetch(): API call took ${Date.now() - _start_fetch} ms`);

		logger.debug('<<< Exiting fetch()');
        return data;
    }
}
