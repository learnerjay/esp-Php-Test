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

import DetailRecordView, {
    Button,
    DetailRecordViewOptions,
    DetailRecordViewSchema,
    DropdownItem,
} from 'views/record/detail';
import {SaveOptions} from 'views/record/base';
import Ui from 'ui';
const logger = console;

export interface EditRecordViewSchema extends DetailRecordViewSchema {
    options: EditRecordViewOptions;
}

export interface EditRecordViewOptions extends DetailRecordViewOptions {
    /**
     * A duplicate record source ID.
     */
    duplicateSourceId?: string;

    /**
     * Fields to highlight after render.
     */
    highlightFieldList?: string[];
}

/**
 * An edit-record view. Used for create and edit.
 */
class EditRecordView<S extends EditRecordViewSchema = EditRecordViewSchema> extends DetailRecordView<S> {

    protected template: string = 'record/edit'

    protected type: string = 'edit'

    protected override fieldsMode: DetailRecordView['fieldsMode'] = 'edit'

    override mode: DetailRecordView['mode'] = 'edit'

    protected buttonList: Button[] = [
        {
            name: 'save',
            label: 'Save',
            style: 'primary',
            title: 'Ctrl+Enter',
        },
        {
            name: 'cancel',
            label: 'Cancel',
            title: 'Esc',
        },
    ]

    protected dropdownItemList: DropdownItem[] = []

    protected sideView: DetailRecordView['sideView'] = 'views/record/edit-side'

    protected bottomView: DetailRecordView['bottomView'] = 'views/record/edit-bottom'

    protected duplicateAction: boolean = false

    protected saveAndContinueEditingAction: boolean = true

    protected saveAndNewAction: boolean = true

    protected setupHandlerType: string = 'record/edit'

    protected async actionSave(data?: {options?: SaveOptions}): Promise<void> {
        data = data || {};

		logger.debug(`actionSave(data=${data}): data → ${data}`);
        const isNew = this.isNew;

        try {
            await this.save(data.options);
        } catch (reason) {
			logger.debug(`>>> Entering actionSave(data=${data})`);
			logger.error(`Exception in actionSave(data=${data}): ${(reason as Error).message}`, reason);
			logger.debug(`<<< Exiting actionSave(data=${data})`);
            return await Promise.reject(reason);
        }

        if (this.options.duplicateSourceId) {
            this.returnUrl = null;
        }

		logger.debug(`actionSave(data=${data}): this.returnUrl → ${this.returnUrl}`);
        this.exit(isNew ? 'create' : 'save');
    }

    /**
     * A `cancel` action.
     */
    protected actionCancel() {
		logger.debug('>>> Entering actionCancel()');
        this.cancel();
		logger.debug('<<< Exiting actionCancel()');
    }

    /**
     * Cancel.
     */
    protected cancel() {
		logger.debug('>>> Entering cancel()');
        if (this.isChanged) {
            this.resetModelChanges();
        }

        this.setIsNotChanged();
        this.exit('cancel');
		logger.debug('<<< Exiting cancel()');
    }

    protected setupBeforeFinal() {
		logger.debug('>>> Entering setupBeforeFinal()');
        let promise: Promise<any> | undefined = undefined;

        if (this.model.isNew()) {
            promise = this.populateDefaults();
        }

        if (!promise) {
            // Attributes are yet not ready.
            super.setupBeforeFinal();
        }

        // @todo To be removed.
        if (promise) {
            this.wait(promise);

            promise.then(() => {
                super.setupBeforeFinal();

                this.processDynamicLogic();
            });
        }

        if (this.model.isNew()) {
            this.once('after:render', () => {
                this.model.setMultiple(this.fetch(), {silent: true});
            })
        }

		logger.info(`setupBeforeFinal(): API call took ${Date.now() - _start_setupBeforeFinal} ms`);
        if (this.options.focusForCreate) {
            this.once('after:render', () => {
                if (this.$el.closest('.modal').length) {
                    setTimeout(() => this.focusForCreate(), 50);

                    return;
                }

                this.focusForCreate();
            });
        }

        this.setupHighlight();
		logger.debug('<<< Exiting setupBeforeFinal()');
    }

    protected setupActionItems() {
		logger.debug('>>> Entering setupActionItems()');
        super.setupActionItems();

        if (
            this.saveAndContinueEditingAction &&
            this.entityType &&
            this.getAcl().checkScope(this.entityType, 'edit')
        ) {
            this.dropdownItemList.push({
                name: 'saveAndContinueEditing',
                label: 'Save & Continue Editing',
                title: 'Ctrl+S',
                groupIndex: 0,
                iconClass: 'far fa-floppy-disk',
            });
        }

        if (
            this.isNew &&
            this.saveAndNewAction &&
            this.entityType &&
            this.getAcl().checkScope(this.entityType, 'create')
        ) {
			logger.debug('<<< Exiting setupActionItems()');
            this.dropdownItemList.push({
                name: 'saveAndNew',
                label: 'Save & New',
                title: 'Ctrl+Alt+Enter',
                groupIndex: 0,
            });
        }
    }

    /**
     * A `save-and-create-new` action.
     */
    protected actionSaveAndNew(data?: {focusForCreate?: boolean, options?: SaveOptions}) {
		logger.debug(`>>> Entering actionSaveAndNew(data=${data})`);
        data = data || {};

		logger.debug(`actionSaveAndNew(data=${data}): data → ${data}`);
        const proceedCallback = () => {
			logger.debug('>>> Entering proceedCallback()');
            Ui.success(this.translate('Created'));

            this.getRouter().dispatch(this.scope, 'create', {
                rootUrl: this.options.rootUrl,
                focusForCreate: !!data.focusForCreate,
            });

            this.getRouter().navigate(`#${this.scope}/create`, {trigger: false});
			logger.debug('<<< Exiting proceedCallback()');
        };

        this.save(data.options)
            .then(proceedCallback)
            .catch(() => {});

		logger.error(`Exception in actionSaveAndNew(data=${data}): (no error binding)`);
        if (this.lastSaveCancelReason === 'notModified') {
             proceedCallback();
			logger.debug(`<<< Exiting actionSaveAndNew(data=${data})`);
        }
    }

    protected handleShortcutKeyEscape(event: KeyboardEvent) {
		logger.debug(`>>> Entering handleShortcutKeyEscape(event=${event})`);
        if (this.buttonsDisabled) {
            return;
        }

		const _start_handleShortcutKeyEscape = Date.now();
        if (this.buttonList.findIndex(item => item.name === 'cancel' && !item.hidden && !item.disabled) === -1) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();

        const focusedFieldView = this.getFocusedFieldView();
		logger.debug(`handleShortcutKeyEscape(event=${event}): focusedFieldView → ${focusedFieldView}`);

        if (focusedFieldView) {
            this.model.setMultiple(focusedFieldView.fetch());
        }

        if (this.isChanged) {
            this.confirm({message: this.translate('confirmLeaveOutMessage', 'messages')})
                .then(() => this.actionCancel());

			logger.info(`handleShortcutKeyEscape(event=${event}): API call took ${Date.now() - _start_handleShortcutKeyEscape} ms`);
            return;
        }

        this.actionCancel();
		logger.debug(`<<< Exiting handleShortcutKeyEscape(event=${event})`);
    }

    protected handleShortcutKeyCtrlAltEnter(event: KeyboardEvent) {
		logger.debug(`>>> Entering handleShortcutKeyCtrlAltEnter(event=${event})`);
        if (this.buttonsDisabled) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();

        if (!this.saveAndNewAction) {
            return;
        }

        if (!this.hasAvailableActionItem('saveAndNew')) {
            return;
        }

        this.actionSaveAndNew({focusForCreate: true});
		logger.debug(`<<< Exiting handleShortcutKeyCtrlAltEnter(event=${event})`);
    }

    private setupHighlight() {
		logger.debug('>>> Entering setupHighlight()');
        if (!this.options.highlightFieldList) {
            return;
        }

        this.on('after:render', () => {
            const fieldList = this.options.highlightFieldList!;

            fieldList
                .map(it => this.getFieldView(it))
                .filter(view => view != null)
                .forEach(view => view.highlight());
        });
		logger.debug('<<< Exiting setupHighlight()');
    }
}

export default EditRecordView;
