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

/** @module views/record/detail-middle */

import View from 'view';
const logger = console;

/**
 * A detail-middle record view.
 */
class DetailMiddleRecordView extends View {

    init() {
		logger.debug('>>> Entering init()');
        this.recordHelper = this.options.recordHelper;
        this.scope = this.model.entityType;
		logger.debug(`init(): this.scope → ${this.scope}`);
		logger.debug('<<< Exiting init()');
    }

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            hiddenPanels: this.recordHelper.getHiddenPanels(),
            hiddenFields: this.recordHelper.getHiddenFields(),
        };
    }

    /**
     * Show a panel.
     *
     * @param {string} name
     */
    showPanel(name) {
		logger.debug(`>>> Entering showPanel(name=${name})`);
        if (this.recordHelper.getPanelStateParam(name, 'hiddenLocked')) {
            return;
        }

        this.showPanelInternal(name);

        this.recordHelper.setPanelStateParam(name, 'hidden', false);
		logger.debug(`<<< Exiting showPanel(name=${name})`);
    }

    /**
     * @param {string} name
     */
    showPanelInternal(name) {
		logger.debug(`>>> Entering showPanelInternal(name=${name})`);
        if (this.isRendered()) {
            this.$el.find('.panel[data-name="'+name+'"]').removeClass('hidden');
        }

        const wasShown = !this.recordHelper.getPanelStateParam(name, 'hidden');

        if (
            !wasShown &&
            this.options.panelFieldListMap &&
            this.options.panelFieldListMap[name]
        ) {
			logger.debug(`showPanelInternal(name=${name}): wasShown → ${wasShown}`);
            this.options.panelFieldListMap[name].forEach(field => {
                const view = this.getFieldView(field);
				logger.debug(`showPanelInternal(name=${name}): view → ${view}`);

                if (!view) {
                    return;
                }

                view.reRender();
            });
			logger.debug(`<<< Exiting showPanelInternal(name=${name})`);
        }
    }

    /**
     * Hide a panel.
     *
     * @param {string} name
     */
    hidePanel(name) {
		logger.debug(`>>> Entering hidePanel(name=${name})`);
        this.hidePanelInternal(name);

        this.recordHelper.setPanelStateParam(name, 'hidden', true);
		logger.debug(`<<< Exiting hidePanel(name=${name})`);
    }

    /**
     * @public
     * @param {string} name A name.
     */
    hidePanelInternal(name) {
		logger.debug(`>>> Entering hidePanelInternal(name=${name})`);
        if (this.isRendered()) {
            this.$el.find('.panel[data-name="'+name+'"]').addClass('hidden');
			logger.debug(`<<< Exiting hidePanelInternal(name=${name})`);
        }
    }

    /**
     * Hide a field.
     *
     * @param {string} name A name.
     */
    hideField(name) {
		logger.debug(`>>> Entering hideField(name=${name})`);
        this.recordHelper.setFieldStateParam(name, 'hidden', true);

        const processHtml = () => {
            const fieldView = this.getFieldView(name);

            if (fieldView) {
                const $field = fieldView.$el;
                const $cell = $field.closest('.cell[data-name="' + name + '"]');
                const $label = $cell.find('label.control-label[data-name="' + name + '"]');

                $field.addClass('hidden');
                $label.addClass('hidden');
                $cell.addClass('hidden-cell');
            }
            else {
                this.$el.find('.cell[data-name="' + name + '"]').addClass('hidden-cell');
                this.$el.find('.field[data-name="' + name + '"]').addClass('hidden');
                this.$el.find('label.control-label[data-name="' + name + '"]').addClass('hidden');
            }
			logger.debug('>>> Entering processHtml()');
			logger.debug('<<< Exiting processHtml()');
        };

        if (this.isRendered()) {
            processHtml();
        }
        else {
            this.once('after:render', () => {
                processHtml();
            });
        }

        const view = this.getFieldView(name);
		logger.debug(`hideField(name=${name}): view → ${view}`);

        if (view) {
            view.setDisabled();
			logger.debug(`<<< Exiting hideField(name=${name})`);
        }
    }

    /**
     * Show a field.
     *
     * @param {string} name A name.
     */
    showField(name) {
		logger.debug(`>>> Entering showField(name=${name})`);
        if (this.recordHelper.getFieldStateParam(name, 'hiddenLocked')) {
            return;
        }

        this.recordHelper.setFieldStateParam(name, 'hidden', false);

        const processHtml = () => {
            const fieldView = this.getFieldView(name);

			logger.debug(`processHtml(): fieldView → ${fieldView}`);
            if (fieldView) {
                const $field = fieldView.$el;
                const $cell = $field.closest('.cell[data-name="' + name + '"]');
                const $label = $cell.find('label.control-label[data-name="' + name + '"]');

                $field.removeClass('hidden');
                $label.removeClass('hidden');
                $cell.removeClass('hidden-cell');
            }
            else {
                this.$el.find('.cell[data-name="' + name + '"]').removeClass('hidden-cell');
                this.$el.find('.field[data-name="' + name + '"]').removeClass('hidden');
                this.$el.find('label.control-label[data-name="' + name + '"]').removeClass('hidden');
            }
        };

        if (this.isRendered()) {
            processHtml();
        }
        else {
            this.once('after:render', () => {
                processHtml();
            });
        }

        const view = this.getFieldView(name);
		logger.debug(`showField(name=${name}): view → ${view}`);

        if (view) {
            if (!view.disabledLocked) {
                view.setNotDisabled();
            }
        }
		logger.debug(`<<< Exiting showField(name=${name})`);
    }

    /**
     * Get field views.
     *
     * @return {Object.<string, module:views/fields/base>}
     */
    getFieldViews() {
		logger.debug('>>> Entering getFieldViews()');
        const fieldViews = {};

        for (const viewKey in this.nestedViews) {
            // noinspection JSUnresolvedReference
            const name = this.nestedViews[viewKey].name;
			logger.debug(`getFieldViews(): name → ${name}`);

            fieldViews[name] = this.nestedViews[viewKey];
        }

		logger.debug('<<< Exiting getFieldViews()');
        return fieldViews;
    }

    /**
     * Get a field view.
     *
     * @param {string} name A field name.
     * @return {module:views/fields/base}
     */
    getFieldView(name) {
		logger.debug(`>>> Entering getFieldView(name=${name})`);
		logger.debug(`<<< Exiting getFieldView(name=${name})`);
        return (this.getFieldViews() || {})[name];
    }

    /**
     * For backward compatibility.
     *
     * @todo Remove.
     */
    getView(name) {
		logger.debug(`>>> Entering getView(name=${name})`);
        let view = super.getView(name);

		logger.debug(`getView(name=${name}): view → ${view}`);
        if (!view) {
            view = this.getFieldView(name);
        }

		logger.debug(`<<< Exiting getView(name=${name})`);
        return view;
    }
}

// noinspection JSUnusedGlobalSymbols
export default DetailMiddleRecordView;
