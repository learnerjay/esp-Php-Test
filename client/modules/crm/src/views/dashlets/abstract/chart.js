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

define('crm:views/dashlets/abstract/chart', ['views/dashlets/abstract/base','lib!flotr2'], function (Dep, Flotr) {
logger.debug(`>>> Entering define(templateContent=${templateContent})`);

    return Dep.extend({

        templateContent: '<div class="chart-container"></div><div class="legend-container"></div>',

        decimalMark: '.',
        thousandSeparator: ',',

        defaultColorList: ['#6FA8D6', '#4E6CAD', '#EDC555', '#ED8F42', '#DE6666', '#7CC4A4', '#8A7CC2', '#D4729B'],
        successColor: '#85b75f',
        gridColor: '#ddd',
        tickColor: '#e8eced',
        textColor: '#333',
        hoverColor: '#FF3F19',
        legendColumnWidth: 110,
        legendColumnNumber: 6,

        labelFormatter: function (v) {
			logger.debug(`>>> Entering labelFormatter(v=${v})`);
			logger.debug(`<<< Exiting labelFormatter(v=${v})`);
            return '<span style="color:'+this.textColor+'">' + v + '</span>';
        },

        init: function () {
			logger.debug('>>> Entering init()');
            Dep.prototype.init.call(this);

            this.fontSizeFactor = this.getThemeManager().getFontSizeFactor();

            this.flotr = Flotr;

			logger.debug(`define(templateContent=${templateContent}): this.flotr → ${this.flotr}`);
            this.successColor = this.getThemeManager().getParam('chartSuccessColor') || this.successColor;
            this.colorList = this.getThemeManager().getParam('chartColorList') || this.defaultColorList;
            this.tickColor = this.getThemeManager().getParam('chartTickColor') || this.tickColor;
            this.gridColor = this.getThemeManager().getParam('chartGridColor') || this.gridColor;
            this.textColor = this.getThemeManager().getParam('textColor') || this.textColor;
            this.hoverColor = this.getThemeManager().getParam('hoverColor') || this.hoverColor;

            if (this.getPreferences().has('decimalMark')) {
                this.decimalMark = this.getPreferences().get('decimalMark')
            } else {
                if (this.getConfig().has('decimalMark')) {
                    this.decimalMark = this.getConfig().get('decimalMark')
                }
            }

            if (this.getPreferences().has('thousandSeparator')) {
                this.thousandSeparator = this.getPreferences().get('thousandSeparator')
            } else {
				logger.debug(`init(): this.flotr → ${this.flotr}`);
                if (this.getConfig().has('thousandSeparator')) {
                    this.thousandSeparator = this.getConfig().get('thousandSeparator')
                }
            }

            this.on('resize', () => {
                if (!this.isRendered()) {
                    return;
                }

                setTimeout(() => {
                    this.adjustContainer();

                    if (this.isNoData()) {
                        this.showNoData();

                        return;
                    }

                    this.draw();
                }, 50);
            });

            $(window).on('resize.chart' + this.id, () => {
                this.adjustContainer();

                if (this.isNoData()) {
                    this.showNoData();

                    return;
                }

                this.draw();
            });

            this.once('remove', () => {
                $(window).off('resize.chart' + this.id)
            });
			logger.debug('<<< Exiting init()');
        },

        formatNumber: function (value, isCurrency, useSiMultiplier) {
			logger.debug(`>>> Entering formatNumber(value=${value},isCurrency=${isCurrency},useSiMultiplier=${useSiMultiplier})`);
            if (value !== null) {
				logger.debug(`<<< Exiting define(templateContent=${templateContent})`);
                let maxDecimalPlaces = 2;

                var currencyDecimalPlaces = this.getConfig().get('currencyDecimalPlaces');
				logger.debug(`formatNumber(value=${value},isCurrency=${isCurrency},useSiMultiplier=${useSiMultiplier}): currencyDecimalPlaces → ${currencyDecimalPlaces}`);

                var siSuffix = '';
				logger.debug(`formatNumber(value=${value},isCurrency=${isCurrency},useSiMultiplier=${useSiMultiplier}): siSuffix → ${siSuffix}`);

                if (useSiMultiplier) {
                    if (value >= 1000000) {
                        siSuffix = 'M';
                        value = value / 1000000;
                    } else if (value >= 1000) {
                        siSuffix = 'k';
                        value = value / 1000;
                    }
                }

                if (isCurrency) {
                    if (currencyDecimalPlaces === 0) {
                        value = Math.round(value);
                    } else if (currencyDecimalPlaces) {
                        value = Math.round(value * Math.pow(10, currencyDecimalPlaces)) /
                            (Math.pow(10, currencyDecimalPlaces));
                    } else {
                        value = Math.round(value * Math.pow(10, maxDecimalPlaces)) / (Math.pow(10, maxDecimalPlaces));
                    }
                } else {
                    let maxDecimalPlaces = 4;

                    if (useSiMultiplier) {
                        maxDecimalPlaces = 2;
                    }

                    value = Math.round(value * Math.pow(10, maxDecimalPlaces)) / (Math.pow(10, maxDecimalPlaces));
                }

				logger.debug(`formatNumber(value=${value},isCurrency=${isCurrency},useSiMultiplier=${useSiMultiplier}): value → ${value}`);
                var parts = value.toString().split(".");
				logger.debug(`formatNumber(value=${value},isCurrency=${isCurrency},useSiMultiplier=${useSiMultiplier}): parts → ${parts}`);
                parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, this.thousandSeparator);

                if (isCurrency) {
                    if (currencyDecimalPlaces === 0) {
                        delete parts[1];
						logger.debug(`<<< Exiting formatNumber(value=${value},isCurrency=${isCurrency},useSiMultiplier=${useSiMultiplier})`);
                    }
                    else if (currencyDecimalPlaces) {
                        var decimalPartLength = 0;

                        if (parts.length > 1) {
                            decimalPartLength = parts[1].length;
                        } else {
                            parts[1] = '';
                        }

                        if (currencyDecimalPlaces && decimalPartLength < currencyDecimalPlaces) {
                            var limit = currencyDecimalPlaces - decimalPartLength;

                            for (let i = 0; i < limit; i++) {
                                parts[1] += '0';
                            }
                        }
                    }
                }

                return parts.join(this.decimalMark) + siSuffix;
            }

            return '';
        },

        getLegendColumnNumber: function () {
			logger.debug('>>> Entering getLegendColumnNumber()');
            const width = this.$el.closest('.panel-body').width();

			logger.debug(`getLegendColumnNumber(): width → ${width}`);
            const legendColumnNumber = Math.floor(width / (this.legendColumnWidth * this.fontSizeFactor));

			logger.debug(`getLegendColumnNumber(): legendColumnNumber → ${legendColumnNumber}`);
			logger.debug('<<< Exiting getLegendColumnNumber()');
            return legendColumnNumber || this.legendColumnNumber;
        },

        getLegendHeight: function () {
			logger.debug('>>> Entering getLegendHeight()');
            const lineNumber = Math.ceil(this.chartData.length / this.getLegendColumnNumber());
            let legendHeight = 0;
			logger.debug(`getLegendHeight(): lineNumber → ${lineNumber}`);

            const lineHeight = (this.getThemeManager().getParam('dashletChartLegendRowHeight') || 19) *
                this.fontSizeFactor;
				logger.debug(`getLegendHeight(): lineHeight → ${lineHeight}`);

            const paddingTopHeight = (this.getThemeManager().getParam('dashletChartLegendPaddingTopHeight') || 7) *
                this.fontSizeFactor;
				logger.debug(`getLegendHeight(): paddingTopHeight → ${paddingTopHeight}`);

            if (lineNumber > 0) {
                legendHeight = lineHeight * lineNumber + paddingTopHeight;
            }

			logger.debug('<<< Exiting getLegendHeight()');
            return legendHeight;
        },

        adjustContainer: function () {
			logger.debug('>>> Entering adjustContainer()');
            const legendHeight = this.getLegendHeight();
            const heightCss = `calc(100% - ${legendHeight.toString()}px)`;
			logger.debug(`adjustContainer(): legendHeight → ${legendHeight}`);
			logger.debug(`adjustContainer(): heightCss → ${heightCss}`);

            this.$container.css('height', heightCss);
			logger.debug('<<< Exiting adjustContainer()');
        },

        adjustLegend: function () {
			logger.debug('>>> Entering adjustLegend()');
            const number = this.getLegendColumnNumber();

			logger.debug(`adjustLegend(): number → ${number}`);
            if (!number) {
                return;
            }

            const dashletChartLegendBoxWidth = (this.getThemeManager().getParam('dashletChartLegendBoxWidth') || 21) *
                this.fontSizeFactor;
				logger.debug(`adjustLegend(): dashletChartLegendBoxWidth → ${dashletChartLegendBoxWidth}`);

            const containerWidth = this.$legendContainer.width();
			logger.debug(`adjustLegend(): containerWidth → ${containerWidth}`);
            const width = Math.floor((containerWidth - dashletChartLegendBoxWidth * number) / number);
			logger.debug(`adjustLegend(): width → ${width}`);
            const columnNumber = this.$legendContainer.find('> table tr:first-child > td').length / 2;
			logger.debug(`adjustLegend(): columnNumber → ${columnNumber}`);

            const tableWidth = (width + dashletChartLegendBoxWidth) * columnNumber;
			logger.debug(`adjustLegend(): tableWidth → ${tableWidth}`);

            this.$legendContainer.find('> table')
                .css('table-layout', 'fixed')
                .attr('width', tableWidth);

            this.$legendContainer.find('td.flotr-legend-label').attr('width', width);
            this.$legendContainer.find('td.flotr-legend-color-box').attr('width', dashletChartLegendBoxWidth);

            this.$legendContainer.find('td.flotr-legend-label > span').each((i, span) => {
                span.setAttribute('title', span.textContent);
            });
			logger.debug('<<< Exiting adjustLegend()');
        },

        afterRender: function () {
			logger.debug('>>> Entering afterRender()');
            this.$el.closest('.panel-body').css({
                'overflow-y': 'visible',
                'overflow-x': 'visible',
            });

            this.$legendContainer = this.$el.find('.legend-container');
            this.$container = this.$el.find('.chart-container');

			logger.debug('<<< Exiting afterRender()');
            this.fetch(function (data) {
				logger.debug('>>> Entering fetch()');
                this.chartData = this.prepareData(data);

                this.adjustContainer();

                if (this.isNoData()) {
                    this.showNoData();

                    return;
                }

                setTimeout(() => {
                    if (!this.$container.length || !this.$container.is(":visible")) {
                        return;
                    }

                    this.draw();
				logger.debug(`<<< Exiting fetch(callback=${callback})`);
                }, 1);
            });
        },

        isNoData: function () {
			logger.debug('>>> Entering isNoData()');
			logger.debug('<<< Exiting isNoData()');
            return false;
        },

        url: function () {},

        prepareData: function (response) {
			logger.debug(`>>> Entering prepareData(response=${response})`);
			logger.debug(`<<< Exiting prepareData(response=${response})`);
            return response;
        },

        fetch: function (callback) {
            Espo.Ajax.getRequest(this.url())
                .then(response => {
                    callback.call(this, response);
                });
        },

        getDateFilter: function () {
			logger.debug('>>> Entering getDateFilter()');
			logger.debug('<<< Exiting getDateFilter()');
            return this.getOption('dateFilter') || 'currentYear';
        },

        showNoData: function () {
			logger.debug('>>> Entering showNoData()');
            this.$container.empty();

            const $text = $('<span>').html(this.translate('No Data')).addClass('text-muted');

            const $div = $('<div>')
                .css('text-align', 'center')
                .css('font-size', 'calc(var(--font-size-base) * 1.2)')
                .css('display', 'table')
                .css('width', '100%')
                .css('height', '100%')
                .css('user-select', 'none');

            $text
                .css('display', 'table-cell')
                .css('vertical-align', 'middle')
                .css('padding-bottom', 'calc(var(--font-size-base) * 1.5)');


            $div.append($text);

            this.$container.append($div);
			logger.debug('<<< Exiting showNoData()');
        },
    });
});
