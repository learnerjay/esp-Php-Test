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

import ModalView from 'views/modal';
import Model from 'model';
import EditForModalRecordView from 'views/record/edit-for-modal';
const logger = console;

class BaseDashletOptionsModalView extends ModalView {

    template = 'dashlets/options/base'

    cssName = 'options-modal'
    className = 'dialog dialog-record'

    /**
     * @protected
     * @type {string}
     */
    name

    /**
     * @protected
     * @type {boolean}
     */
    escapeDisabled = true

    /**
     * @protected
     * @type {boolean}
     */
    saveDisabled = false;

    buttonList = [
        {
            name: 'save',
            label: 'Apply',
            style: 'primary',
            title: 'Ctrl+Enter',
        },
        {
            name: 'cancel',
            label: 'Cancel',
            title: 'Esc',
        },
    ]

    shortcutKeys = {
        /** @this BaseDashletOptionsModalView */
        'Control+Enter': function (e) {
            this.handleShortcutKeyCtrlEnter(e);
        },
        /** @this BaseDashletOptionsModalView */
        'Escape': function (e) {
			logger.info(`>>> Entering Escape(e=${e})`);
            if (this.saveDisabled) {
                return;
            }

			const _start_Escape_78 = Date.now();
            e.stopPropagation();
            e.preventDefault();

            const focusedFieldView = this.getRecordView().getFocusedFieldView();
			logger.debug(`Escape(e=${e}): focusedFieldView → ${focusedFieldView}`);

            if (focusedFieldView) {
                this.model.set(focusedFieldView.fetch(), {skipReRender: true});
            }

            if (this.getRecordView().hasChanged()) {
                this.confirm(this.translate('confirmLeaveOutMessage', 'messages'))
                    .then(() => this.actionClose());

				logger.debug(`Escape(e=${e}): API call took ${Date.now() - _start_Escape_78} ms`);
                return;
            }

            this.actionClose();
			logger.info(`<<< Exiting Escape(e=${e})`);
        },
    }

    data() {
		logger.info('>>> Entering data()');
		logger.info('<<< Exiting data()');
        return {
            options: this.optionsData,
        };
    }

    getDetailLayout() {
		logger.info('>>> Entering getDetailLayout()');
        let layout = this.getMetadata().get(['dashlets', this.name, 'options', 'layout']);

        if (layout) {
            return layout;
        }

        layout = [{rows: []}];

        let i = 0;
        let row = [];

        for (const field in this.fields) {
            if (!(i % 2)) {
                row = [];

                layout[0].rows.push(row);
            }

            row.push({name: field});

            i++;
        }

		logger.info('<<< Exiting getDetailLayout()');
        return layout;
    }

    init() {
		logger.info('>>> Entering init()');
        super.init();

        this.fields = Espo.Utils.cloneDeep(this.options.fields);
        this.fieldList = Object.keys(this.fields);
        this.optionsData = this.options.optionsData;
        this.name = this.options.name;
		logger.debug(`init(): this.name → ${this.name}`);
    }

    setup() {
		logger.info('>>> Entering setup()');
        this.id = 'dashlet-options';

        const model = this.model = new Model();

		logger.debug(`setup(): this.id → ${this.id}`);
		logger.debug(`setup(): model → ${model}`);
		logger.debug(`setup(): model.dashletName → ${model.dashletName}`);
		logger.debug(`setup(): model.userId → ${model.userId}`);
        model.name = 'DashletOptions';
		logger.debug(`setup(): model.name → ${model.name}`);
        model.setDefs({fields: this.fields});
        model.set(this.optionsData);

        this.dataObject = {
            dashletName: this.name,
            userId: this.options.userId,
        };

		logger.debug(`setup(): this.dataObject → ${this.dataObject}`);
        model.dashletName = this.name;
        model.userId = this.options.userId;

        this.middlePanelDefs = {};
        this.middlePanelDefsList = [];
		logger.debug(`setup(): this.middlePanelDefs → ${this.middlePanelDefs}`);

        this.setupBeforeFinal();

        this.recordView = new EditForModalRecordView({
            model: model,
            detailLayout: this.getDetailLayout(),
            dataObject: this.dataObject,
        });

		logger.debug(`setup(): this.middlePanelDefsList → ${this.middlePanelDefsList}`);
        this.assignView('record', this.recordView, '.record');

        this.$header =
            $('<span>')
                .append(
                    $('<span>').text(this.getLanguage().translate('Dashlet Options')),
                    ' &middot; ',
                    $('<span>').text(this.getLanguage().translate(this.name, 'dashlets')),
                );
			logger.info('<<< Exiting setup()');
    }

    setupBeforeFinal() {}

    onBackdropClick() {
		logger.info('>>> Entering onBackdropClick()');
        if (this.getRecordView().hasChanged()) {
            return;
        }

        this.close();
		logger.info('<<< Exiting onBackdropClick()');
    }

    /**
     * @return {import('views/record/edit').default}
     */
    getRecordView() {
		logger.info('>>> Entering getRecordView()');
		logger.info('<<< Exiting getRecordView()');
        return this.recordView;
    }

    /**
     * @return {Object|null}
     */
    fetchAttributes() {
		logger.info('>>> Entering fetchAttributes()');
        const attributes = this.getRecordView().fetch();

		const _start_fetchAttributes_204 = Date.now();
		logger.debug(`fetchAttributes(): attributes → ${attributes}`);
        if (this.getRecordView().validate()) {
            return null;
        }

		logger.debug(`fetchAttributes(): API call took ${Date.now() - _start_fetchAttributes_204} ms`);
		logger.info('<<< Exiting fetchAttributes()');
        return attributes;
    }

    actionSave() {
		logger.info('>>> Entering actionSave()');
        const attributes = this.fetchAttributes();

		logger.debug(`actionSave(): attributes → ${attributes}`);
        if (attributes == null) {
            return;
        }

        this.trigger('save', attributes);
		logger.info('<<< Exiting actionSave()');
    }

    getFieldViews(withHidden) {
		logger.info(`>>> Entering getFieldViews(withHidden=${withHidden})`);
        if (!this.hasView('record')) {
            return {};
        }

		logger.info(`<<< Exiting getFieldViews(withHidden=${withHidden})`);
        return this.getRecordView().getFieldViews(withHidden);
    }

    getFieldView(name) {
		logger.info(`>>> Entering getFieldView(name=${name})`);
		logger.info(`<<< Exiting getFieldView(name=${name})`);
        return (this.getFieldViews(true) || {})[name] || null;
    }

    hideField(name, locked) {
		logger.info(`>>> Entering hideField(name=${name},locked=${locked})`);
        if (!this.getRecordView()) {
            this.whenRendered().then(() => this.hideField(name), locked);

            return;
        }

        this.getRecordView().hideField(name, locked);
		logger.info(`<<< Exiting hideField(name=${name},locked=${locked})`);
    }

    showField(name) {
		logger.info(`>>> Entering showField(name=${name})`);
        if (!this.getRecordView()) {
            this.whenRendered().then(() => this.showField(name));

            return;
        }

        this.getRecordView().showField(name);
		logger.info(`<<< Exiting showField(name=${name})`);
    }

    /**
     * @protected
     * @param {KeyboardEvent} e
     */
    handleShortcutKeyCtrlEnter(e) {
		logger.info(`>>> Entering handleShortcutKeyCtrlEnter(e=${e})`);
        e.preventDefault();
        e.stopPropagation();

        if (
            document.activeElement instanceof HTMLInputElement ||
            document.activeElement instanceof HTMLTextAreaElement
        ) {
            document.activeElement.dispatchEvent(new Event('change', {bubbles: true}));
        }

        this.actionSave();
		logger.info(`<<< Exiting handleShortcutKeyCtrlEnter(e=${e})`);
    }
}

export default BaseDashletOptionsModalView;
