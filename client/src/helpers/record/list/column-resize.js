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

/**
 * @internal
 */
export default class ListColumnResizeHelper {

    /**
     * @type {{
     *     startX: number,
     *     startWidth: number,
     *     thElement: HTMLTableCellElement,
     *     name: string,
     *     inPx: boolean,
     *     onRight: boolean,
     *     newWidth: number|null,
     *     thElements: HTMLTableCellElement[],
     * }}
     * @private
     */
    item

    /**
     * A min width in pixels.
     *
     * @private
     * @type {number}
     */
    minWidth = 30

    static selector = 'table > thead > tr > th > .column-resizer';

    /**
     * @param {import('views/record/list-base').default} view
     * @param {import('helpers/list/settings').default} helper
     */
    constructor(view, helper) {
		logger.debug(`>>> Entering constructor(view=${view},helper=${helper})`);
        /** @private */
        this.view = view;
        /** @private */
        this.helper = helper;
		logger.debug(`constructor(view=${view},helper=${helper}): this.view → ${this.view}`);
		logger.debug(`constructor(view=${view},helper=${helper}): view → ${view}`);

        /**
         * @private
         * @type {number}
         */
        this.fontSizeFactor = view.getThemeManager().getFontSizeFactor();
		logger.debug(`constructor(view=${view},helper=${helper}): helper → ${helper}`);
		logger.debug(`constructor(view=${view},helper=${helper}): this.helper → ${this.helper}`);

        this.onPointerUpBind = this.onPointerUp.bind(this);
        this.onPointerMoveBind = this.onPointerMove.bind(this);

        view.addHandler('pointerdown', ListColumnResizeHelper.selector, (/** PointerEvent */e, target) => {
            this.onPointerDown(e, target);
        });
		logger.debug(`<<< Exiting constructor(view=${view},helper=${helper})`);
    }

    /**
     * @private
     * @param {PointerEvent} event
     * @param {HTMLElement} target
     */
    onPointerDown(event, target) {
		logger.debug(`>>> Entering onPointerDown(event=${event},target=${target})`);
        if (!event.isPrimary) {
            return;
        }

        this.startResizeInit(event, target)

        window.addEventListener('pointerup', this.onPointerUpBind);
        window.addEventListener('pointermove', this.onPointerMoveBind);
		logger.debug(`<<< Exiting onPointerDown(event=${event},target=${target})`);
    }

    /**
     * @private
     * @param {PointerEvent} event
     * @param {HTMLElement} target
     */
    startResizeInit(event, target) {
		logger.debug(`>>> Entering startResizeInit(event=${event},target=${target})`);
        const th = /** @type {HTMLTableCellElement} */target.parentNode;

        const thElements = [...th.parentNode.querySelectorAll(':scope > th.field-header-cell')]
            .filter(it => !it.style.width);

		logger.debug(`startResizeInit(event=${event},target=${target}): thElements → ${thElements}`);
        this.item = {
            startX: event.clientX,
            startWidth: th.clientWidth,
            thElement: th,
            name: th.dataset.name,
            inPx: th.style.width && th.style.width.endsWith('px'),
            onRight: target.classList.contains('column-resizer-right'),
            newWidth: null,
            thElements: thElements,
        };

		logger.debug(`startResizeInit(event=${event},target=${target}): this.item → ${this.item}`);
        document.body.style.cursor = 'col-resize';

        const trElement = this.item.thElement.closest('tr');
		logger.debug(`startResizeInit(event=${event},target=${target}): trElement → ${trElement}`);

        trElement.classList.add('being-column-resized');
        this.item.thElement.classList.add('being-resized');
		logger.debug(`<<< Exiting startResizeInit(event=${event},target=${target})`);
    }

    /**
     * @private
     * @param {number} width
     */
    isWidthOk(width) {
		logger.debug(`>>> Entering isWidthOk(width=${width})`);
        if (width < this.minWidth * this.fontSizeFactor) {
            return false;
        }

        for (const th of this.item.thElements) {
            if (th.style.width) {
                continue;
            }

            if (th.clientWidth < this.minWidth * this.fontSizeFactor) {
                return false;
            }
        }

		logger.debug(`<<< Exiting isWidthOk(width=${width})`);
        return true;
    }

    /**
     * @private
     * @param {PointerEvent} event
     */
    onPointerMove(event) {
		logger.debug(`>>> Entering onPointerMove(event=${event})`);
        let diff = event.clientX - this.item.startX;

        if (!this.item.onRight) {
            diff *= -1;
        }

        const width = this.item.startWidth + diff;

        if (!this.isWidthOk(width)) {
            return;
        }

        const previousWidth = this.item.newWidth;
        const previousStyleWidth = this.item.thElement.style.width;

        this.item.newWidth = width;
        this.item.thElement.style.width = width.toString() + 'px';

        if (!this.isWidthOk(width)) {
            if (previousWidth) {
                this.item.newWidth = previousWidth;
            }

            this.item.thElement.style.width = previousStyleWidth;
        }
		logger.debug(`<<< Exiting onPointerMove(event=${event})`);
    }

    /**
     * @private
     */
    onPointerUp() {
		logger.debug('>>> Entering onPointerUp()');
        window.removeEventListener('pointermove', this.onPointerMoveBind);
        window.removeEventListener('pointerup', this.onPointerUpBind);
        document.body.style.cursor = '';

        const width = this.item.newWidth;

        if (width === null) {
            this.disableResizingState();

            return;
        }

        let unit = 'px';
		logger.debug(`onPointerUp(): unit → ${unit}`);
        let value = width;

        if (!this.item.inPx) {
            const tableElement = this.item.thElement.closest('table');
			logger.debug(`onPointerUp(): tableElement → ${tableElement}`);

            const tableWidth = tableElement.clientWidth;

            const factor = Math.pow(10, 4);
			logger.debug(`onPointerUp(): factor → ${factor}`);
            const widthPercents = width / tableWidth;
            const widthPercentsRounded = Math.floor(factor * widthPercents * 100) / factor;
			logger.debug(`onPointerUp(): widthPercentsRounded → ${widthPercentsRounded}`);

            this.item.thElement.style.width = widthPercentsRounded.toString() + '%';

            unit = '%';
            value = widthPercentsRounded;
        }

        if (this.item.inPx) {
            value = value / this.fontSizeFactor;
        }

        this.helper.storeColumnWidth(this.item.name, {value: value, unit: unit});

        this.disableResizingState();
		logger.debug('<<< Exiting onPointerUp()');
    }

    /**
     * @private
     */
    disableResizingState() {
		logger.debug('>>> Entering disableResizingState()');
        const trElement = this.item.thElement.closest('tr')

		logger.debug(`disableResizingState(): trElement → ${trElement}`);
        trElement.classList.remove('being-column-resized');
        this.item.thElement.classList.remove('being-resized');

        this.item = undefined;
		logger.debug(`disableResizingState(): this.item → ${this.item}`);
		logger.debug('<<< Exiting disableResizingState()');
    }
}
