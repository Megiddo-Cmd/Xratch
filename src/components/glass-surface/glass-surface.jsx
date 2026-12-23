import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import styles from './glass-surface.css';

let glassFilterCounter = 0;

/**
 * Volumetric GlassSurface inspired by ReactBits (reactbits.dev/components/glass-surface).
 * Combines SVG refraction displacement, frosted backdrop blur, and layered specular borders.
 */
const GlassSurface = ({
    children,
    className,
    style,
    borderRadius = 18,
    blur = 18,
    opacity = 0.22,
    distortionScale = 12,
    as: Component = 'div',
    ...rest
}) => {
    const filterIdRef = React.useRef(null);
    if (!filterIdRef.current) {
        glassFilterCounter += 1;
        filterIdRef.current = `xratch-glass-filter-${glassFilterCounter}`;
    }
    const filterId = filterIdRef.current;

    const surfaceStyle = {
        borderRadius: typeof borderRadius === 'number' ? `${borderRadius}px` : borderRadius,
        '--glass-blur': `${blur}px`,
        '--glass-bg-opacity': opacity,
        '--glass-filter-url': `url(#${filterId})`,
        ...style
    };

    return (
        <Component
            className={classNames(styles.glassSurface, className)}
            style={surfaceStyle}
            {...rest}
        >
            <svg className={styles.glassFilterDefs} aria-hidden="true" width="0" height="0">
                <defs>
                    <filter id={filterId} x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
                        <feTurbulence
                            type="fractalNoise"
                            baseFrequency="0.012 0.018"
                            numOctaves="2"
                            seed="7"
                            result="noise"
                        />
                        <feGaussianBlur in="noise" stdDeviation="1.6" result="softNoise" />
                        <feDisplacementMap
                            in="SourceGraphic"
                            in2="softNoise"
                            scale={distortionScale}
                            xChannelSelector="R"
                            yChannelSelector="G"
                        />
                    </filter>
                </defs>
            </svg>
            <div className={styles.glassSheen} aria-hidden="true" />
            <div className={styles.glassContent}>
                {children}
            </div>
        </Component>
    );
};

GlassSurface.propTypes = {
    as: PropTypes.elementType,
    blur: PropTypes.number,
    borderRadius: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    children: PropTypes.node,
    className: PropTypes.string,
    distortionScale: PropTypes.number,
    opacity: PropTypes.number,
    style: PropTypes.object
};

export default GlassSurface;
